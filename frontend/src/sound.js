let audioContext = null

function unlock() {
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    audioContext = new AudioCtx()
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume()
  }
}

window.addEventListener('click', unlock)
window.addEventListener('keydown', unlock)
window.addEventListener('touchstart', unlock)

export function getAudioContext() {
  return audioContext
}
