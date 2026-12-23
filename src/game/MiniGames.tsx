import { MAX_MOONS as MAX, useBoard, type Cell } from './board'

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
  const health = useBoard((s) => s.moons)
  return (
    <div className="moon-demo">
      <MoonBar health={health} />
      <button type="button" onClick={() => useBoard.setState({ moons: health <= 0 ? MAX : Math.max(0, health - 0.25) })}>
        {health <= 0 ? 'Respawn' : 'Take 0.25 damage'}
      </button>
    </div>
  )
}

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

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
  const board = useBoard((s) => s.cells)
  const setBoard = (cells: Cell[]) => useBoard.setState({ cells })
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
