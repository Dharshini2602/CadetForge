import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

export default function InterviewAndFitness({ userId, piq }) {
  const [subTab, setSubTab] = useState('interview')

  const [runTime, setRunTime] = useState('')
  const [pushups, setPushups] = useState('')
  const [situps, setSitups] = useState('')
  const [notes, setNotes] = useState('')
  const [saveStatus, setSaveStatus] = useState('')
  const [logs, setLogs] = useState([])

  useEffect(() => {
    fetchFitnessLogs()
  }, [])

  async function fetchFitnessLogs() {
    const { data } = await supabase
      .from('test_attempts')
      .select('*')
      .eq('user_id', userId)
      .eq('test_type', 'FITNESS')
      .order('created_at', { ascending: false })
      .limit(10)

    if (data) setLogs(data)
  }

  async function handleSaveLog(e) {
    e.preventDefault()
    setSaveStatus('Saving log...')

    const payload = [
      {
        run_2_4km: runTime.trim() || '—',
        pushups: Number(pushups) || 0,
        situps: Number(situps) || 0,
        notes: notes.trim() || '—'
      }
    ]

    const { error } = await supabase.from('test_attempts').insert({
      user_id: userId,
      test_type: 'FITNESS',
      responses: payload,
      completed_count: Number(pushups) || 0
    })

    if (error) {
      setSaveStatus(`Error: ${error.message}`)
    } else {
      setSaveStatus('Workout logged!')
      setRunTime('')
      setPushups('')
      setSitups('')
      setNotes('')
      fetchFitnessLogs()
    }
  }

  const piqQuestions = [
    {
      category: 'Entry & Motivation',
      question: `Why do you want to join the Indian Army through ${piq?.target_entry || 'your chosen entry'}, and what do you know about the training at the academy?`
    },
    {
      category: 'Academics (Rapid Fire)',
      question: `Tell me about your ${piq?.education || 'academic background'}: your favourite subjects, toughest subject, percentage trend, and how your degree helps you as an officer.`
    },
    {
      category: 'Hobbies & Interests',
      question: `You listed "${piq?.hobbies || 'your hobbies'}" in your PIQ. How often do you pursue them, and what have they taught you recently?`
    },
    {
      category: 'Leadership & Achievements',
      question: `Walk me through "${piq?.achievements || 'your key achievements'}". What was the hardest decision you had to make as a leader or teammate?`
    },
    {
      category: 'Self-Awareness (CIQ)',
      question: 'Tell me 3 strengths and 3 weaknesses of yours. What concrete steps are you taking right now to fix your weaknesses?'
    },
    {
      category: 'Current Affairs & Defence',
      question: 'Name 3 recent geopolitical or defence developments in India and explain how they impact national security.'
    }
  ]

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          onClick={() => setSubTab('interview')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition ${
            subTab === 'interview'
              ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
          }`}
        >
          PIQ Interview Bank
        </button>
        <button
          onClick={() => setSubTab('fitness')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition ${
            subTab === 'fitness'
              ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
          }`}
        >
          Physical &amp; GTO Tracker
        </button>
      </div>

      {subTab === 'interview' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-1">Personal Interview (IO) Question Bank</h2>
          <p className="text-xs text-slate-400 mb-6">
            Auto-tailored from your Digital PIQ. Practice answering each out loud in 60–90 seconds with clarity and honesty.
          </p>

          <div className="space-y-3">
            {piqQuestions.map((item, idx) => (
              <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                <span className="inline-block text-[10px] uppercase tracking-wider font-semibold text-emerald-400 mb-1">
                  {item.category}
                </span>
                <p className="text-sm text-slate-200">{item.question}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'fitness' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-1">Physical &amp; GTO Readiness Log</h2>
            <p className="text-xs text-slate-400 mb-6">
              Track your 2.4 km run time, push-ups, sit-ups, and GTO obstacle prep against academy standards.
            </p>

            <form onSubmit={handleSaveLog} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">2.4 km Run Time</label>
                  <input
                    type="text"
                    placeholder="e.g., 12:30"
                    value={runTime}
                    onChange={(e) => setRunTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Push-ups</label>
                  <input
                    type="number"
                    placeholder="e.g., 25"
                    value={pushups}
                    onChange={(e) => setPushups(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Sit-ups</label>
                  <input
                    type="number"
                    placeholder="e.g., 35"
                    value={situps}
                    onChange={(e) => setSitups(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">GTO / Workout Notes</label>
                <input
                  type="text"
                  placeholder="e.g., Practiced rope climbing & 5km endurance jog"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-lg text-sm transition"
                >
                  Log Workout
                </button>
                {saveStatus && <span className="text-xs text-emerald-400">{saveStatus}</span>}
              </div>
            </form>
          </div>

          {logs.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-slate-300 mb-3">Recent Fitness Logs</h3>
              <div className="space-y-2">
                {logs.map((log) => {
                  const entry = log.responses?.[0] || {}
                  return (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-950 border border-slate-800 rounded-lg px-4 py-3"
                    >
                      <span className="text-slate-400">
                        {new Date(log.created_at).toLocaleDateString()}
                      </span>
                      <div className="flex gap-4 text-slate-200">
                        <span>2.4km: <strong className="text-emerald-400">{entry.run_2_4km}</strong></span>
                        <span>Push-ups: <strong className="text-emerald-400">{entry.pushups}</strong></span>
                        <span>Sit-ups: <strong className="text-emerald-400">{entry.situps}</strong></span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}