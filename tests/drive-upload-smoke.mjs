import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import ts from "typescript"

const require = createRequire(import.meta.url)
const source = ts.transpileModule(
  readFileSync(new URL("../lib/google-drive.ts", import.meta.url), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }
).outputText
const module = { exports: {} }
new Function("require", "module", "exports", source)(
  (name) => (name === "server-only" ? {} : require(name)),
  module,
  module.exports
)
const { uploadReportPicture, driveRequest } = module.exports
const bytes = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64"
)
let picture
try {
  picture = await uploadReportPicture(bytes, "image/png")
  console.log("PASS: uploaded test PNG to configured Google Drive folder")
  const response = await driveRequest(
    `drive/v3/files/${encodeURIComponent(picture.id)}?alt=media&supportsAllDrives=true`
  )
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes)
  console.log("PASS: retrieved image matches uploaded bytes")
} catch (error) {
  console.error("FAIL:", error.message)
  process.exitCode = 1
} finally {
  if (picture) {
    await driveRequest(
      `drive/v3/files/${encodeURIComponent(picture.id)}?supportsAllDrives=true`,
      { method: "DELETE" }
    )
    console.log("PASS: removed test image")
  }
}
