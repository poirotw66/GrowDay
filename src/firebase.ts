/**
 * Firebase initialization for Auth (Google) and Firestore (game state sync).
 * Set VITE_FIREBASE_* in .env.local - see docs/FIREBASE_SETUP.md.
 *
 * The SDK is loaded on demand. It is roughly half the JavaScript this app
 * ships and is entirely optional at runtime — without configuration, or for a
 * guest who never signs in, none of it needs to be downloaded. So every import
 * below is a type-only import (erased at build time) and the real modules come
 * in through dynamic import(), which lets the bundler split them into their own
 * chunks. Anything added here must keep that property: a top-level
 * `import ... from 'firebase/...'` would pull the SDK straight back into the
 * main bundle.
 */

import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { FirebaseStorage } from 'firebase/storage';
import type { GameState } from './types';
import { mergeGameState } from './utils/mergeGameState';

// Helper to clean environment variables (remove quotes and trailing commas)
const cleanEnvVar = (value: string | undefined): string | undefined => {
  if (!value) return undefined;
  return value.trim().replace(/^["']|["'],?\s*$/g, '');
};

const firebaseConfig = {
  apiKey: cleanEnvVar(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnvVar(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnvVar(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnvVar(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnvVar(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnvVar(import.meta.env.VITE_FIREBASE_APP_ID),
};

/**
 * Whether Firebase *can* be used. Derived from configuration alone so callers
 * can branch on it during render without waiting for a download.
 */
export const isFirebaseEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let appPromise: Promise<FirebaseApp> | null = null;
let authPromise: Promise<Auth> | null = null;
let dbPromise: Promise<Firestore> | null = null;
let storagePromise: Promise<FirebaseStorage> | null = null;

function loadApp(): Promise<FirebaseApp> {
  if (!appPromise) {
    appPromise = import('firebase/app').then(({ initializeApp, getApps }) =>
      getApps().length === 0 ? initializeApp(firebaseConfig) : (getApps()[0] as FirebaseApp),
    );
  }
  return appPromise;
}

/** Resolves the Auth instance, or null when Firebase is not configured. */
export function loadAuth(): Promise<Auth | null> {
  if (!isFirebaseEnabled) return Promise.resolve(null);
  if (!authPromise) {
    authPromise = Promise.all([loadApp(), import('firebase/auth')]).then(([app, { getAuth }]) =>
      getAuth(app),
    );
  }
  return authPromise;
}

/** Resolves the Firestore instance, or null when Firebase is not configured. */
export function loadDb(): Promise<Firestore | null> {
  if (!isFirebaseEnabled) return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = Promise.all([loadApp(), import('firebase/firestore')]).then(
      ([app, { getFirestore }]) => getFirestore(app),
    );
  }
  return dbPromise;
}

/** Resolves the Storage instance, or null when Firebase is not configured. */
export function loadStorage(): Promise<FirebaseStorage | null> {
  if (!isFirebaseEnabled) return Promise.resolve(null);
  if (!storagePromise) {
    storagePromise = Promise.all([loadApp(), import('firebase/storage')]).then(
      ([app, { getStorage }]) => getStorage(app),
    );
  }
  return storagePromise;
}

// Debug helper: Log Firebase config status (always log in production for debugging)
if (typeof window !== 'undefined') {
  const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const debugEnabled = new URLSearchParams(window.location.search).has('debug-firebase');

  // Always log in production, or if debug-firebase is in URL (intentional debug output)
  if (!isDev || debugEnabled) {
    /* eslint-disable no-console */
    console.group('🔥 Firebase Configuration Status');
    console.log('Environment:', isDev ? 'Development' : 'Production');
    console.log('API Key:', firebaseConfig.apiKey ? `✅ Set (${firebaseConfig.apiKey.substring(0, 10)}...)` : '❌ Missing');
    console.log('Auth Domain:', firebaseConfig.authDomain || '❌ Missing');
    console.log('Project ID:', firebaseConfig.projectId || '❌ Missing');
    console.log('Storage Bucket:', firebaseConfig.storageBucket || '❌ Missing');
    console.log('Messaging Sender ID:', firebaseConfig.messagingSenderId || '❌ Missing');
    console.log('App ID:', firebaseConfig.appId || '❌ Missing');
    console.log('Firebase Configured:', isFirebaseEnabled ? '✅ Yes' : '❌ No');
    console.log('SDK loading:', 'on demand (auth on sign-in, firestore on sync, storage on upload)');

    // Check raw environment variables
    console.log('Raw env vars:', {
      VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY ? 'Set' : 'Missing',
      VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID ? 'Set' : 'Missing',
    });

    if (!isFirebaseEnabled) {
      console.error('❌ Firebase is NOT enabled. Check:');
      console.error('1. GitHub Secrets are set correctly');
      console.error('2. Environment variables are injected during build');
      console.error('3. Add ?debug-firebase to URL for more info');
    }
    console.groupEnd();
    /* eslint-enable no-console */
  }
}

const USERS_COLLECTION = 'users';
const GAME_STATE_FIELD = 'gameState';
const UPDATED_AT_FIELD = 'updatedAt';

export async function getGameStateForUser(uid: string): Promise<unknown | null> {
  const { doc, getDoc, getDocFromServer } = await import('firebase/firestore');
  const db = await loadDb();
  if (!db) {
    throw new Error('Firestore is not initialized. Please check your Firebase configuration.');
  }
  const ref = doc(db, USERS_COLLECTION, uid);
  // Force read from server to avoid stale cache (e.g. after delete habit)
  try {
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    return data[GAME_STATE_FIELD] ?? null;
  } catch (e) {
    // Fallback to cache if offline
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) return null;
      const data = snap.data();
      return data[GAME_STATE_FIELD] ?? null;
    } catch (fallbackError) {
      console.error('Failed to read from Firestore (both server and cache)', fallbackError);
      throw e; // Throw original error
    }
  }
}

/**
 * Firestore does not accept undefined as a field value. Serialize via JSON to strip
 * undefined (e.g. habit.petNickname, DayLog.position) before writing.
 *
 * The write runs in a transaction that re-reads the stored save and merges the
 * local one into it. A plain overwrite here was silently destroying check-ins:
 * with two devices open, whichever uploaded second replaced the other's day.
 * The transaction also closes the race between the read and the write, so a
 * check-in landing from another device mid-flight is not lost either.
 *
 * Returns the state that was actually stored, which may contain data this
 * device had not seen — callers should adopt it.
 */
export async function setGameStateForUser(
  uid: string,
  gameState: GameState,
): Promise<GameState> {
  const { doc, runTransaction } = await import('firebase/firestore');
  const db = await loadDb();
  if (!db) {
    throw new Error('Firestore is not initialized. Please check your Firebase configuration.');
  }
  const ref = doc(db, USERS_COLLECTION, uid);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const stored = snap.exists() ? (snap.data()?.[GAME_STATE_FIELD] as GameState | undefined) : undefined;
    const merged = mergeGameState(gameState, stored ?? null);
    const sanitized = JSON.parse(JSON.stringify(merged));
    tx.set(ref, { [GAME_STATE_FIELD]: sanitized, [UPDATED_AT_FIELD]: new Date().toISOString() });
    return sanitized as GameState;
  });
}
