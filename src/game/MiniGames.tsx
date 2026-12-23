import { useState } from 'react'

const MAX = 5

function Moon({ fill }: { fill: number }) {
  // The thresholds from Healthbar.cs: over half is a full moon, over a quarter a half moon.
  const phase = fill <= 0 ? 'gone' : fill > 0.5 ? 'full' : fill > 0.25 ? 'half' : 'crescent'
  return (
    <svg viewBox="0 0 40 40" className={`moon moon-${phase}`} aria-hidden="true">
      <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray={phase === 'gone' ? '3 5' : undefined} />
      {phase === 'full' && (
        <>
          <circle cx="20" cy="20" r="16" fill="#ffe9a8" stroke="#16121f" strokeWidth="2.5" />
          <circle cx="14" cy="15" r="3" fill="#e5bf62" />
          <circle cx="25" cy="24" r="4" fill="#e5bf62" />
        </>
      )}
      {phase === 'half' && <path d="M20 4a16 16 0 0 1 0 32z" fill="#ffe9a8" stroke="#16121f" strokeWidth="2.5" />}
      {phase === 'crescent' && <path d="M20 4a16 16 0 0 1 0 32 21 21 0 0 0 0-32z" fill="#ffe9a8" stroke="#16121f" strokeWidth="2.5" />}
    </svg>
  )
}

export function MoonBar({ health }: { health: number }) {
  return (
    <span className="moons" role="img" aria-label={`Health: ${health} of ${MAX}`}>
      {Array.from({ length: MAX }, (_, i) => (
        <Moon key={i} fill={Math.min(1, Math.max(0, health - i))} />
      ))}
    </span>
  )
}

export function MoonDemo() {
  const [health, setHealth] = useState(4.5)
  return (
    <div className="moon-demo">
      <MoonBar health={health} />
      <button type="button" onClick={() => setHealth((h) => (h <= 0 ? MAX : Math.max(0, h - 0.25)))}>
        {health <= 0 ? 'Respawn' : 'Take 0.25 damage'}
      </button>
    </div>
  )
}

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
type Cell = 'X' | 'O' | null

const winner = (b: Cell[]) => LINES.find(([a, c, d]) => b[a] && b[a] === b[c] && b[a] === b[d])

/** Win, block, centre, corner, anything. Beatable with a fork. */
function reply(b: Cell[]) {
  const finish = (who: Cell) => {
    for (const line of LINES) {
      const marks = line.map((i) => b[i])
      if (marks.filter((m) => m === who).length === 2 && marks.includes(null)) return line[marks.indexOf(null)]
    }
    return -1
  }
  const win = finish('O')
  if (win >= 0) return win
  const block = finish('X')
  if (block >= 0) return block
  return [4, 0, 2, 6, 8, 1, 3, 5, 7].find((i) => !b[i]) ?? -1
}

export function TicTacToe() {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null))
  const line = winner(board)
  const over = !!line || board.every(Boolean)
  const status = line ? (board[line[0]] === 'X' ? 'You win.' : 'The computer wins.') : over ? 'A draw.' : 'You are X.'

  const play = (i: number) => {
    if (board[i] || over) return
    const next = [...board]
    next[i] = 'X'
    if (!winner(next) && next.some((c) => !c)) next[reply(next)] = 'O'
    setBoard(next)
  }

  return (
    <div className="ttt">
      <div className="ttt-board">
        {board.map((c, i) => (
          <button key={i} type="button" onClick={() => play(i)} data-win={line?.includes(i) || undefined} aria-label={`Square ${i + 1}, ${c ?? 'empty'}`}>
            {c === 'X' && <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg>}
            {c === 'O' && <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /></svg>}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {status}{' '}
        {over && (
          <button type="button" className="text-button" onClick={() => setBoard(Array(9).fill(null))}>
            Play again
          </button>
        )}
      </p>
    </div>
  )
}

export function BirdPanel() {
  return (
    <svg viewBox="0 0 360 220" className="bird-panel" role="img" aria-label="A small bird flying between two pipes">
      <g className="bird-pipes" stroke="#16121f" strokeWidth="4" strokeLinejoin="round">
        {[0, 210, 420].map((x, i) => {
          const gap = [92, 128, 92][i]
          return (
            <g key={x} transform={`translate(${x + 40} 0)`}>
              <path d={`M0-6h52v${gap - 42}H0z`} fill="#4bb35a" />
              <path d={`M36-6h16v${gap - 42}H36z`} fill="#2c7f4a" stroke="none" />
              <path d={`M-7 ${gap - 66}h66v22H-7z`} fill="#7fd98a" />
              <path d={`M0 ${gap + 46}h52V230H0z`} fill="#4bb35a" />
              <path d={`M36 ${gap + 46}h16V230H36z`} fill="#2c7f4a" stroke="none" />
              <path d={`M-7 ${gap + 32}h66v22H-7z`} fill="#7fd98a" />
            </g>
          )
        })}
      </g>
      <g className="bird-body">
        <g transform="translate(148 104)" stroke="#16121f" strokeWidth="4" strokeLinejoin="round">
          <ellipse rx="25" ry="20" fill="#ffd23f" />
          <path d="M20-4l20 6-20 9z" fill="#ff6a3d" />
          <circle cx="10" cy="-8" r="7" fill="#fff" />
          <circle cx="12" cy="-8" r="2.5" fill="#16121f" stroke="none" />
          <path d="M-22 0c8 14 22 12 26-2-9-5-18-5-26 2z" fill="#fff3c2" />
        </g>
      </g>
    </svg>
  )
}
