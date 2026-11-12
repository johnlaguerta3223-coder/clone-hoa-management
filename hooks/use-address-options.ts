"use client"

import { useEffect, useState } from "react"

import {
  getAddressOptions,
  type AddressOption,
} from "@/services/address-service"
import type { RegistrationDraft } from "@/services/registration-service"

type UpdateDraft = (name: keyof RegistrationDraft, value: string) => void

export function useAddressOptions(updateDraft: UpdateDraft) {
  const [regions, setRegions] = useState<AddressOption[]>([])
  const [provinces, setProvinces] = useState<AddressOption[]>([])
  const [cities, setCities] = useState<AddressOption[]>([])
  const [barangays, setBarangays] = useState<AddressOption[]>([])
  const [regionCode, setRegionCode] = useState("")
  const [provinceCode, setProvinceCode] = useState("")
  const [cityCode, setCityCode] = useState("")
  const [loadingLevel, setLoadingLevel] = useState<string | null>("regions")
  const [addressError, setAddressError] = useState("")

  useEffect(() => {
    let active = true
    getAddressOptions("regions")
      .then((options) => active && setRegions(options))
      .catch(() => active && setAddressError("Unable to load regions."))
      .finally(() => active && setLoadingLevel(null))
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!regionCode) return
    let active = true
    getAddressOptions("provinces", regionCode)
      .then((options) => active && setProvinces(options))
      .catch(() => active && setAddressError("Unable to load provinces."))
      .finally(() => active && setLoadingLevel(null))
    return () => {
      active = false
    }
  }, [regionCode])

  useEffect(() => {
    if (!provinceCode) return
    let active = true
    getAddressOptions("cities", provinceCode)
      .then((options) => active && setCities(options))
      .catch(() => active && setAddressError("Unable to load cities."))
      .finally(() => active && setLoadingLevel(null))
    return () => {
      active = false
    }
  }, [provinceCode])

  useEffect(() => {
    if (!cityCode) return
    let active = true
    getAddressOptions("barangays", cityCode)
      .then((options) => active && setBarangays(options))
      .catch(() => active && setAddressError("Unable to load barangays."))
      .finally(() => active && setLoadingLevel(null))
    return () => {
      active = false
    }
  }, [cityCode])

  function selectRegion(value: string) {
    const nextRegionCode =
      regions.find((option) => option.name === value)?.code ?? ""
    setAddressError("")
    setLoadingLevel(nextRegionCode ? "provinces" : null)
    setRegionCode(nextRegionCode)
    setProvinceCode("")
    setCityCode("")
    setProvinces([])
    setCities([])
    setBarangays([])
    updateDraft("region", value)
    updateDraft("province", "")
    updateDraft("province_other", "")
    updateDraft("city", "")
    updateDraft("city_other", "")
    updateDraft("barangay", "")
    updateDraft("barangay_other", "")
  }

  function selectProvince(value: string) {
    const nextProvinceCode =
      provinces.find((option) => option.name === value)?.code ?? ""
    setAddressError("")
    setLoadingLevel(nextProvinceCode ? "cities" : null)
    setProvinceCode(nextProvinceCode)
    setCityCode("")
    setCities([])
    setBarangays([])
    updateDraft("province", value)
    updateDraft("city", "")
    updateDraft("city_other", "")
    updateDraft("barangay", "")
    updateDraft("barangay_other", "")
  }

  function selectCity(value: string) {
    const nextCityCode =
      cities.find((option) => option.name === value)?.code ?? ""
    setAddressError("")
    setLoadingLevel(nextCityCode ? "barangays" : null)
    setCityCode(nextCityCode)
    setBarangays([])
    updateDraft("city", value)
    updateDraft("barangay", "")
    updateDraft("barangay_other", "")
  }

  return {
    addressError,
    barangays: barangays.map(({ name }) => name),
    cities: cities.map(({ name }) => name),
    isLoading: (level: string) => loadingLevel === level,
    provinces: provinces.map(({ name }) => name),
    regions: regions.map(({ name }) => name),
    selectBarangay: (value: string) => updateDraft("barangay", value),
    selectCity,
    selectProvince,
    selectRegion,
  }
}
