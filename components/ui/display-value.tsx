export function isMissingValue(value: unknown) {
  return (
    value == null ||
    (typeof value === "string" &&
      ["", "?", "\u2014", "not provided", "null", "undefined"].includes(
        value.trim().toLowerCase()
      ))
  )
}
export function DisplayValue({ value }: { value: unknown }) {
  return isMissingValue(value) ? (
    <span className="font-normal text-muted-foreground">Not provided</span>
  ) : (
    <>{String(value)}</>
  )
}
