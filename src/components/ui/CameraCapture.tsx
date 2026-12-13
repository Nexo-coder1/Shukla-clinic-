import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, RefreshCw, Check } from 'lucide-react'
import { Modal } from './Modal'
import { Button } from './Button'

/**
 * Camera capture with permission handling, live preview, retake and confirm.
 * Images are resized to a max edge of 720px before being handed back.
 */
export function CameraCapture({
  open,
  onClose,
  onCapture,
}: {
  open: boolean
  onClose: () => void
  onCapture: (dataUrl: string) => void
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setError(null)
    setPreview(null)

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera is not available in this browser or requires HTTPS.')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
        }
      } catch {
        setError('Camera permission was denied. Allow camera access in your browser settings and retry.')
      }
    }
    start()
    return () => {
      cancelled = true
      stop()
    }
  }, [open, stop])

  function capture() {
    const video = videoRef.current
    if (!video) return
    const maxEdge = 720
    const scale = Math.min(1, maxEdge / Math.max(video.videoWidth || 1, video.videoHeight || 1))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round((video.videoWidth || 640) * scale)
    canvas.height = Math.round((video.videoHeight || 480) * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    setPreview(canvas.toDataURL('image/jpeg', 0.72))
  }

  function confirm() {
    if (!preview) return
    onCapture(preview)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Capture photo"
      description="Position the subject within the frame, then capture."
      footer={
        preview ? (
          <>
            <Button variant="ghost" onClick={() => setPreview(null)}>
              <RefreshCw className="h-4 w-4" /> Retake
            </Button>
            <Button onClick={confirm}>
              <Check className="h-4 w-4" /> Use photo
            </Button>
          </>
        ) : (
          <Button onClick={capture} disabled={Boolean(error)}>
            <Camera className="h-4 w-4" /> Capture
          </Button>
        )
      }
    >
      {error ? (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-danger/10 p-6 text-center text-sm text-danger">
          <CameraOff className="h-8 w-8" />
          {error}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl bg-glacier-navy">
          {preview ? (
            <img src={preview} alt="Captured preview" className="mx-auto max-h-[50vh] w-full object-contain" />
          ) : (
            <video ref={videoRef} playsInline muted className="mx-auto max-h-[50vh] w-full object-contain" />
          )}
        </div>
      )}
    </Modal>
  )
}
