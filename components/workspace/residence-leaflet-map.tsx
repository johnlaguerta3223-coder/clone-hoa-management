"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

const DEFAULT_LAT = 14.7566
const DEFAULT_LNG = 121.0442

const markerIcon = L.divIcon({
  className: "hoa-leaflet-pin",
  html: `<div style="display:grid;place-items:center;width:32px;height:32px;border-radius:9999px;background:#10b981;color:#ffffff;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.3);font-weight:700;font-size:14px;">⌂</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
})

export function ResidenceLeafletMap({
  latitude,
  longitude,
  title,
  subtitle,
  onSelectLocation,
}: {
  latitude?: string
  longitude?: string
  title: string
  subtitle: string
  onSelectLocation?: (lat: string, lng: string) => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)

  const parsedLat = Number(latitude)
  const parsedLng = Number(longitude)
  const lat =
    latitude && Number.isFinite(parsedLat) && Math.abs(parsedLat) <= 90
      ? parsedLat
      : DEFAULT_LAT
  const lng =
    longitude && Number.isFinite(parsedLng) && Math.abs(parsedLng) <= 180
      ? parsedLng
      : DEFAULT_LNG

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 17,
      scrollWheelZoom: true,
    })

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map)

    const marker = L.marker([lat, lng], {
      icon: markerIcon,
      draggable: Boolean(onSelectLocation),
    }).addTo(map)

    marker.bindPopup(
      `<div style="font-size:12px;line-height:1.4"><strong>${title}</strong><br/>${subtitle}</div>`
    )

    if (onSelectLocation) {
      marker.on("dragend", () => {
        const pos = marker.getLatLng()
        onSelectLocation(pos.lat.toFixed(6), pos.lng.toFixed(6))
      })

      map.on("click", (event: L.LeafletMouseEvent) => {
        const { lat: clickLat, lng: clickLng } = event.latlng
        marker.setLatLng([clickLat, clickLng])
        onSelectLocation(clickLat.toFixed(6), clickLng.toFixed(6))
      })
    }

    mapRef.current = map
    markerRef.current = marker

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize()
    }, 150)

    return () => {
      window.clearTimeout(resizeTimer)
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return
    markerRef.current.setLatLng([lat, lng])
    markerRef.current.setPopupContent(
      `<div style="font-size:12px;line-height:1.4"><strong>${title}</strong><br/>${subtitle}</div>`
    )
    mapRef.current.setView([lat, lng], mapRef.current.getZoom(), {
      animate: true,
    })
  }, [lat, lng, title, subtitle])

  return (
    <div className="relative h-80 w-full overflow-hidden rounded-b-xl">
      <div ref={containerRef} className="h-full w-full z-0" />
    </div>
  )
}
