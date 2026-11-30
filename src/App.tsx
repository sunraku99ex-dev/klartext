import { useMemo, useState } from 'react'
import { analyze, type Lang, type Stats } from './lib/readability'
import { convert, FAILED_PART, type Converted, type Level } from './lib/convert'
import { EXAMPLES } from './lib/examples'

const saved = <T extends string>(key: string, fallback: T) => (localStorage.getItem(key) as T) ?? fallback

export default function App() {
  const [input, setInput] = useState(() => localStorage.getItem('klartext-input') ?? '')
  const [level, setLevel] = useState<Level>(() => saved('klartext-level', 'B1'))
  const [result, setResult] = useState<Converted | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const before = useMemo(() => analyze(input, 'de'), [input])

  async function run() {
    if (!input.trim() || busy) return
    setBusy(true)
    setResult(null)
    localStorage.setItem('klartext-input', input)
    try {
      const r = await convert(input, level, setStatus)
      setResult(r)
      setStatus(r.fallback ? 'Some parts could not be simplified. English used Google Translate there.' : '')
    } catch (e) {
      setStatus(`Something went wrong: ${(e as Error).message}. Please try again.`)
    } finally {
      setBusy(false)
    }
  }

  function chooseLevel(l: Level) {
    setLevel(l)
    localStorage.setItem('klartext-level', l)
  }

  return (
    <div className="page">
      <header>
        <div className="brand">
          <span className="logo">K</span>
          <div>
            <h1>KlarText</h1>
            <p>Turn complicated German into simple German and plain English.</p>
          </div>
        </div>
      </header>

      <section className="card">
        <div className="row">
          <h2>German text</h2>
          <div className="examples">
            Try:
            {EXAMPLES.map((ex) => (
              <button key={ex.title} className="chip" onClick={() => setInput(ex.text)}>
                {ex.title}
              </button>
            ))}
          </div>
        </div>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste a letter, contract, article … (Deutsch)"
          rows={9}
        />
        <div className="row">
          <div className="segmented" role="radiogroup" aria-label="Simple German level">
            {(['B1', 'A2'] as Level[]).map((l) => (
              <button key={l} className={level === l ? 'on' : ''} onClick={() => chooseLevel(l)} role="radio" aria-checked={level === l}>
                {l === 'B1' ? 'Einfache Sprache · B1' : 'Leichte Sprache · A2'}
              </button>
            ))}
          </div>
          <span className="grow" />
          {input && (
            <button className="ghost" onClick={() => { setInput(''); setResult(null); setStatus('') }}>
              Clear
            </button>
          )}
          <button className="primary" onClick={run} disabled={busy || !input.trim()}>
            {busy ? 'Working…' : 'Simplify & translate'}
          </button>
        </div>
        {before && <StatsBar stats={before} />}
        {status && <p className={`status ${busy ? '' : 'warn'}`}>{busy && <span className="spinner" />}{status}</p>}
      </section>

      <div className="outputs">
        <Output title="Einfaches Deutsch" lang="de" text={result?.de} busy={busy} compareTo={before} />
        <Output title="English" lang="en" text={result?.en} busy={busy} />
      </div>

      <footer>
        Readability: Amstad formula (German) and Flesch reading ease (English), 0 = very hard, 100 = very easy.
        AI text by Pollinations. Always check important texts.
      </footer>
    </div>
  )
}

function Output({ title, lang, text, busy, compareTo }: {
  title: string
  lang: Lang
  text?: string
  busy: boolean
  compareTo?: Stats | null
}) {
  const [copied, setCopied] = useState(false)
  const stats = useMemo(() => (text && !text.includes(FAILED_PART) ? analyze(text, lang) : null), [text, lang])

  async function copy() {
    await navigator.clipboard.writeText(text ?? '')
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <section className="card output">
      <div className="row">
        <h2>{title}</h2>
        <span className="grow" />
        {stats && <Score stats={stats} delta={compareTo ? stats.score - compareTo.score : undefined} />}
        <button className="ghost" onClick={copy} disabled={!text}>{copied ? 'Copied ✓' : 'Copy'}</button>
      </div>
      {busy ? (
        <div className="skeleton"><i /><i /><i /><i /></div>
      ) : text ? (
        <div className="text" lang={lang}>{text}</div>
      ) : (
        <p className="empty">The result appears here.</p>
      )}
      {stats && <StatsBar stats={stats} showScore={false} />}
    </section>
  )
}

function Score({ stats, delta }: { stats: Stats; delta?: number }) {
  const hue = Math.round(stats.score * 1.2)
  return (
    <span className="score" style={{ '--hue': hue } as React.CSSProperties} title="Reading ease, 0–100">
      {stats.score} · {stats.label}
      {delta !== undefined && delta !== 0 && <b>{delta > 0 ? ` +${delta}` : ` ${delta}`}</b>}
    </span>
  )
}

function StatsBar({ stats, showScore = true }: { stats: Stats; showScore?: boolean }) {
  return (
    <div className="stats">
      {showScore && <Score stats={stats} />}
      <span>{stats.words} words</span>
      <span>{stats.wordsPerSentence} words / sentence</span>
      <span>{stats.hardWords.length} long words</span>
      {stats.hardWords.length > 0 && (
        <span className="hard" title="Words with 13+ letters">
          {stats.hardWords.slice(0, 6).join(', ')}{stats.hardWords.length > 6 ? ' …' : ''}
        </span>
      )}
    </div>
  )
}
