import { signInWithEmailAndPassword, signOut } from "firebase/auth"

import { auth } from "@/lib/firebase"
import { requestJson } from "@/services/api-client"

export async function signInStudent(email: string, password: string) {
  try {
    if (!email.includes("@")) {
      const result = await requestJson<{ email: string }>(
        "/api/auth/resolve-username",
        {
          method: "POST",
          body: JSON.stringify({ username: email }),
        },
        "Unable to find that username."
      )
      email = result.email
    }
    const credential = await signInWithEmailAndPassword(auth, email, password)
    await credential.user.reload()

    if (!credential.user.emailVerified) {
      throw new Error("Please verify your email address before signing in.")
    }

    const idToken = await credential.user.getIdToken(true)
    await requestJson<{ success: boolean; access_role: number }>(
      "/api/auth/session",
      {
        method: "POST",
        body: JSON.stringify({ id_token: idToken }),
      },
      "Unable to sign in."
    )
  } catch (error) {
    if (auth.currentUser) await signOut(auth).catch(() => undefined)
    throw error
  }
}

export async function signOutStudent() {
  const results = await Promise.allSettled([
    requestJson<{ success: boolean }>(
      "/api/auth/session",
      { method: "DELETE" },
      "Unable to close the session."
    ),
    signOut(auth),
  ])
  const failure = results.find((result) => result.status === "rejected")
  if (failure?.status === "rejected") throw failure.reason
}
