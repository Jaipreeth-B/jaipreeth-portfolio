/** Everything you hear is synthesised here. Off until the visitor turns it on. */
let ctx: AudioContext | null = null
let on = false

function tone(freq: number, length: number, gain: number, type: OscillatorType = 'sine', delay = 0, slideTo?: number) {
  if (!on || !ctx) return
  const t = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length)
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(gain, t + 0.01)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(amp).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + length)
}

export const sound = {
  toggle() {
    on = !on
    if (on) {
      ctx ??= new AudioContext()
      void ctx.resume()
      sound.echo()
    }
    return on
  },
  echo() {
    // Bell partials: the inharmonic ones are what make it sound like metal.
    for (const [ratio, gain, length] of [[1, 0.16, 2.6], [2.01, 0.08, 1.8], [2.76, 0.05, 1.2], [5.4, 0.02, 0.5]])
      tone(220 * ratio, length, gain)
  },
  found() {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, 0.07, 'triangle', 0.12 + i * 0.09))
  },
  hit() {
    tone(150, 0.5, 0.3, 'sawtooth', 0, 40)
  },
  alert() {
    tone(660, 0.16, 0.06, 'square')
    tone(880, 0.22, 0.06, 'square', 0.12)
  },
  thunder() {
    if (!on || !ctx) return
    const seconds = 3
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      data[i] = last * 9 * Math.exp((-3.2 * i) / data.length)
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.connect(ctx.destination)
    src.start()
  },
}
