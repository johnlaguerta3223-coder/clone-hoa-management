"use client"
import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Field, control } from "@/components/workspace/field"
import { MAX_PICTURE_BYTES } from "@/lib/report-picture"
export function PictureInput() {
  const input = useRef<HTMLInputElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const alive = useRef(true)
  const [camera, setCamera] = useState(false)
  const [starting, setStarting] = useState(false)
  const [preview, setPreview] = useState("")
  const [error, setError] = useState("")
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stream.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview]
  )
  useEffect(() => {
    if (camera && video.current) video.current.srcObject = stream.current
  }, [camera])
  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setCamera(false)
  }
  function select(file?: File) {
    setError("")
    if (!file) return
    if (
      file.size > MAX_PICTURE_BYTES ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setError("Choose a JPG, PNG, or WebP picture up to 5 MB.")
      if (input.current) input.current.value = ""
      setPreview("")
      return
    }
    const files = new DataTransfer()
    files.items.add(file)
    if (input.current) input.current.files = files.files
    setPreview(URL.createObjectURL(file))
  }
  async function start() {
    setError("")
    setStarting(true)
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error("Camera unavailable")
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      })
      if (!alive.current) {
        media.getTracks().forEach((t) => t.stop())
        return
      }
      stream.current = media
      setCamera(true)
    } catch {
      if (alive.current)
        setError(
          "Unable to open the camera. Allow camera access or upload a picture."
        )
    } finally {
      if (alive.current) setStarting(false)
    }
  }
  function capture() {
    const source = video.current
    if (!source?.videoWidth) {
      setError("Wait for the camera to be ready.")
      return
    }
    const canvas = document.createElement("canvas")
    const scale = Math.min(1, 1920 / source.videoWidth)
    canvas.width = source.videoWidth * scale
    canvas.height = source.videoHeight * scale
    canvas
      .getContext("2d")
      ?.drawImage(source, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (!alive.current) return
        if (blob) {
          select(
            new File([blob], "incident-camera.jpg", { type: "image/jpeg" })
          )
          stop()
        } else setError("Capture failed. Please try again.")
      },
      "image/jpeg",
      0.85
    )
  }
  return (
    <Field label="Picture (required)">
      <input
        ref={input}
        className={control}
        type="file"
        name="picture"
        required
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => select(e.target.files?.[0])}
      />
      <span className="text-xs text-muted-foreground">
        Upload a JPG, PNG, or WebP picture up to 5 MB, or capture one with your
        camera.
      </span>
      <Button
        type="button"
        variant="outline"
        onClick={start}
        disabled={camera || starting}
      >
        {starting ? "Opening camera?" : "Use camera"}
      </Button>
      {camera && (
        <div className="grid gap-2">
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            className="max-h-64 w-full rounded-lg bg-black"
          />
          <div className="flex gap-2">
            <Button type="button" onClick={capture}>
              Capture photo
            </Button>
            <Button type="button" variant="outline" onClick={stop}>
              Close camera
            </Button>
          </div>
        </div>
      )}
      {preview && (
        <div className="grid gap-2">
          <Image
            unoptimized
            width={640}
            height={480}
            src={preview}
            alt="Selected incident picture"
            className="max-h-64 rounded-lg object-contain"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (input.current) input.current.value = ""
              setPreview("")
            }}
          >
            Remove picture
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </Field>
  )
}
