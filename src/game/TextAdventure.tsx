import { useReducer } from 'react'

/**
 * The game from Text-Based-Adventure-Game, ported from its Java source with
 * the same rooms, weapons, monsters and odds.
 */
type Room = 'gate' | 'guard' | 'crossroad' | 'river' | 'forest' | 'encounter' | 'fight' | 'result'

interface State {
  room: Room
  hp: number
  weapon: { name: string; dmg: number }
  ring: boolean
  monster: { name: string; hp: number; attack: number; line: string } | null
  text: string
  choices: [label: string, action: string][]
}

const roll = (n: number) => Math.floor(Math.random() * n)

const start: State = {
  room: 'gate',
  hp: 10,
  weapon: { name: 'Knife', dmg: 3 },
  ring: false,
  monster: null,
  text: '',
  choices: [],
}

function enter(s: State, action: string): State {
  switch (action) {
    case 'gate':
      return {
        ...s,
        text: 'You are at the gate of the town. A guard is standing in front of you.',
        choices: [['Talk to the guard', 'guard'], ['Attack the guard', 'attackGuard'], ['Leave', 'crossroad']],
      }
    case 'guard':
      return s.ring
        ? { ...s, text: 'Guard: Oh, you killed that monster? Thank you so much. You are our true hero! Welcome to our town!', choices: [['Play again', 'restart']] }
        : { ...s, text: "Guard: Hello stranger. I have never seen your face. I'm sorry, but we can't let a stranger enter our town.", choices: [['Step back', 'gate']] }
    case 'attackGuard':
      return hurt({ ...s, text: "Guard: Hey, don't be stupid! The guard hit you so hard that you gave up.", choices: [['Step back', 'gate']] }, 3)
    case 'crossroad':
      return {
        ...s,
        text: 'You are at a crossroad. If you go south, you will go back to town.',
        choices: [['Go north', 'river'], ['Go east', 'forest'], ['Go south', 'gate'], ['Go west', 'west']],
      }
    case 'river':
      return { ...s, hp: s.hp + 2, text: 'There is a river. You drink the water and rest at the riverside. Your HP is recovered by 2.', choices: [['Go south', 'crossroad']] }
    case 'forest': {
      const i = roll(100) + 1
      const back: State['choices'] = [['Go west', 'crossroad']]
      if (i < 56 && s.weapon.name !== 'Excalibur')
        return { ...s, weapon: { name: 'Long Sword', dmg: 12 }, text: 'You walked into a forest and found a Long Sword.', choices: back }
      if (i > 95)
        return { ...s, weapon: { name: 'Excalibur', dmg: 600 }, text: "You found a shiny sword buried inside an ancient cave. It's the legendary Excalibur!", choices: back }
      return hurt({ ...s, text: 'You wandered the forest for too long. You fainted!', choices: back }, 1)
    }
    case 'west': {
      const goblin = roll(100) + 1 < 90
      const monster = goblin
        ? { name: 'Goblin', hp: roll(20) + 1, attack: 6, line: 'The goblin hit you with his club!' }
        : { name: 'Dragon', hp: roll(2000) + 1000, attack: 3000, line: 'Dragon used Fire Breath!' }
      return { ...s, monster, text: `You encounter a ${monster.name}!`, choices: [['Fight', 'fight'], ['Run', 'crossroad']] }
    }
    case 'fight':
      return { ...s, text: `${s.monster!.name}: ${s.monster!.hp} HP. What do you do?`, choices: [['Attack', 'attack'], ['Run', 'crossroad']] }
    case 'attack': {
      const dmg = roll(s.weapon.dmg)
      const monster = { ...s.monster!, hp: s.monster!.hp - dmg }
      const text = `You attacked the ${monster.name} and gave ${dmg} damage!`
      return monster.hp > 0
        ? { ...s, monster, text, choices: [['Brace yourself', 'monster']] }
        : { ...s, monster, ring: true, text: `${text} You have defeated it, and it dropped a Silver Ring.`, choices: [['Go east', 'crossroad']] }
    }
    case 'monster':
      return hurt({ ...s, text: s.monster!.line, choices: [['Keep fighting', 'fight']] }, roll(s.monster!.attack))
    default:
      return enter(start, 'gate')
  }
}

function hurt(s: State, damage: number): State {
  const hp = s.hp - damage
  const text = `${s.text} You received ${damage} damage.`
  return hp > 0 ? { ...s, hp, text } : { ...s, hp: 0, text: `${text} You died. Game over.`, choices: [['Play again', 'restart']] }
}

export function TextAdventure() {
  const [s, go] = useReducer(enter, start, (init) => enter(init, 'gate'))
  return (
    <div className="adventure">
      <p className="adventure-status">
        <span>HP {s.hp}</span>
        <span>{s.weapon.name}</span>
        {s.ring && <span>Silver Ring</span>}
      </p>
      <p className="adventure-text" aria-live="polite">
        {s.text}
      </p>
      <div className="adventure-choices">
        {s.choices.map(([label, action]) => (
          <button key={label} type="button" onClick={() => go(action)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
