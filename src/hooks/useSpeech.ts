import { useCallback, useEffect, useRef, useState } from 'react'

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
}

type SpeechCtor = new () => SpeechRecognitionLike

/** Browser speech-to-text. Results always land in editable text — never auto-saved. */
export function useSpeech(lang: 'en-IN' | 'hi-IN', onText: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [supported, setSupported] = useState(false)
  const recogRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
    setSupported(Boolean(Ctor))
    if (!Ctor) return
    const recog = new Ctor()
    recog.continuous = true
    recog.interimResults = false
    recog.lang = lang
    recog.onresult = (event) => {
      let text = ''
      for (let i = 0; i < event.results.length; i += 1) {
        text += event.results[i][0].transcript
      }
      if (text.trim()) onText(text.trim())
    }
    recog.onerror = () => setListening(false)
    recog.onend = () => setListening(false)
    recogRef.current = recog
    return () => {
      try {
        recog.stop()
      } catch {
        // ignore
      }
    }
  }, [lang, onText])

  const start = useCallback(() => {
    if (!recogRef.current) return
    try {
      recogRef.current.start()
      setListening(true)
    } catch {
      setListening(false)
    }
  }, [])

  const stop = useCallback(() => {
    try {
      recogRef.current?.stop()
    } catch {
      // ignore
    }
    setListening(false)
  }, [])

  return { listening, supported, start, stop }
}
