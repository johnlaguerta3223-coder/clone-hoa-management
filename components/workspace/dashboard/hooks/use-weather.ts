"use client"

import { useEffect, useState } from "react"

export type WeatherCondition = "clear" | "cloudy" | "fog" | "rain" | "storm"

export type WeatherInfo = {
  temperature: number
  condition: WeatherCondition
  label: string
}

/** Caloocan City (Barangay 173), Metro Manila */
export const DEFAULT_COORDS = { latitude: 14.7566, longitude: 121.0447 }

function mapWeatherCode(code: number): { condition: WeatherCondition; label: string } {
  if (code === 0) return { condition: "clear", label: "Clear sky" }
  if (code <= 2) return { condition: "cloudy", label: "Partly cloudy" }
  if (code === 3) return { condition: "cloudy", label: "Overcast" }
  if (code === 45 || code === 48) return { condition: "fog", label: "Foggy" }
  if (code >= 95) return { condition: "storm", label: "Thunderstorm" }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
    return { condition: "rain", label: "Rainy" }
  return { condition: "cloudy", label: "Cloudy" }
}

const REFRESH_MS = 15 * 60 * 1000

export function useWeather(
  latitude = DEFAULT_COORDS.latitude,
  longitude = DEFAULT_COORDS.longitude
) {
  const [weather, setWeather] = useState<WeatherInfo | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=Asia%2FManila`
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok) return
        const data = await response.json()
        const current = data?.current
        if (!current || typeof current.temperature_2m !== "number") return
        const { condition, label } = mapWeatherCode(Number(current.weather_code ?? 3))
        setWeather({
          temperature: Math.round(current.temperature_2m),
          condition,
          label,
        })
      } catch {
        // Weather is decorative; ignore network failures.
      }
    }

    void load()
    const timer = window.setInterval(() => void load(), REFRESH_MS)
    return () => {
      controller.abort()
      window.clearInterval(timer)
    }
  }, [latitude, longitude])

  return weather
}
