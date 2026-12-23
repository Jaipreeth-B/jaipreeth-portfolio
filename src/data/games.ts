export type LandmarkId = 'bell' | 'skyline' | 'pipes' | 'sword' | 'tiles' | 'camp' | 'gate'

export interface Landmark {
  id: LandmarkId
  x: number
  z: number
  title: string
  line: string
  /** Section of the page that tells the full story. */
  section: string
}

export const landmarks: Landmark[] = [
  {
    id: 'bell',
    x: -5,
    z: -8,
    title: 'Isle of Echoes',
    line: 'A 27K-line survival-horror game in Unity 6, where enemies hunt by sound.',
    section: 'isle',
  },
  {
    id: 'skyline',
    x: 8,
    z: -7.5,
    title: 'Skyline Dash',
    line: 'Team platformer. I built the health system, respawn and camera start.',
    section: 'games',
  },
  {
    id: 'pipes',
    x: 13,
    z: 1.5,
    title: 'Flappy Bird',
    line: 'Physics-based 2D arcade game in Unity, with its own spawner and scoring.',
    section: 'bird',
  },
  {
    id: 'sword',
    x: 2.5,
    z: 2.5,
    title: 'Text-based adventure',
    line: 'A branching story game in Java Swing. Excalibur is in there somewhere.',
    section: 'adventure',
  },
  {
    id: 'tiles',
    x: 9,
    z: 9,
    title: 'Tic-tac-toe in C',
    line: 'Where it started, in first year: a board, an array and a win check.',
    section: 'tiles',
  },
  {
    id: 'camp',
    x: -6,
    z: 9.5,
    title: 'Mentor camp',
    line: 'Over 400 students supported in data structures and algorithms.',
    section: 'path',
  },
  {
    id: 'gate',
    x: -12.5,
    z: 0.5,
    title: 'GATE CS 2026',
    line: '96th percentile, placing in the top 4% of candidates nationwide.',
    section: 'gate',
  },
]

export const isleSystems = [
  {
    name: 'Sound propagation',
    text: 'Noise falls off with distance, is blocked per listener by non-allocating raycasts, and changes across 8 surface types. During thunder, player noise drops to 5%.',
  },
  {
    name: 'Enemy AI',
    text: 'A 9-state machine fed by sight, hearing and smell, moving on NavMesh. Boids drive the fish schools, and a companion has its own AI.',
  },
  {
    name: 'Combat and feel',
    text: 'Melee with hit-stop and camera shake, ability progression, and crafting defined entirely in data.',
  },
  {
    name: 'World state',
    text: 'Day and night, weather, and versioned JSON saves written atomically so a crash cannot corrupt a file.',
  },
  {
    name: 'Shaders',
    text: 'Four hand-written HLSL shaders: procedural sky, depth-faded water, x-ray reveal and particles.',
  },
  {
    name: 'Editor tooling',
    text: 'About 10K lines of tools that generate the whole playable scene from a single command.',
  },
]

export const isleFacts = [
  { value: '27K', label: 'lines of C#' },
  { value: '236', label: 'scripts' },
  { value: '11', label: 'assembly definitions' },
  { value: '13', label: 'milestone releases' },
]

export const gameSkills = [
  { group: 'Languages', items: ['C++', 'C#', 'C', 'Python', 'Go', 'Java', 'SQL', 'HLSL'] },
  {
    group: 'Engine and graphics',
    items: ['Unity 6', 'URP', 'NavMesh AI', 'Input System', 'UI Toolkit', 'Profiler', 'Custom HLSL shaders', 'Procedural mesh generation'],
  },
  {
    group: 'Gameplay systems',
    items: ['AI state machines', 'Perception systems', 'Procedural generation', 'Data-driven design', 'Save and load serialization', 'Editor tooling'],
  },
  { group: 'Backend and tools', items: ['PostgreSQL', 'Redis', 'Docker', 'Git and Git LFS', 'Visual Studio', 'Linux'] },
]
