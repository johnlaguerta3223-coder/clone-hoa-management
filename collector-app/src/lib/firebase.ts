import AsyncStorage from "@react-native-async-storage/async-storage"
import { getApps, initializeApp } from "firebase/app"
import {
  getAuth,
  initializeAuth,
  // @ts-expect-error -- react-native persistence helper is exported by firebase/auth in RN bundler
  getReactNativePersistence,
  type Auth,
} from "firebase/auth"

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL ?? "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? "",
}

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig)

let authInstance: Auth
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  })
} catch {
  authInstance = getAuth(app)
}

export const auth = authInstance
