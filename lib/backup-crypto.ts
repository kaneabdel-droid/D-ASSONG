'use client'

import type { DAssongDatabase } from './types'

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export async function exportEncryptedBackup(db: DAssongDatabase, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const plain = new TextEncoder().encode(JSON.stringify(db))
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)

  const toB64 = (arr: Uint8Array) => btoa(String.fromCharCode(...arr))
  return JSON.stringify({
    app: 'D-ASSONG',
    alg: 'AES-256-GCM-PBKDF2',
    v: 1,
    salt: toB64(salt),
    iv: toB64(iv),
    data: toB64(new Uint8Array(cipher)),
    exportedAt: new Date().toISOString(),
  })
}

export async function importEncryptedBackup(rawJson: string, password: string): Promise<DAssongDatabase> {
  const parsed = JSON.parse(rawJson)
  if (parsed.app !== 'D-ASSONG' || !parsed.salt || !parsed.iv || !parsed.data) {
    throw new Error('Fichier de sauvegarde D-ASSONG invalide.')
  }
  const fromB64 = (s: string) => {
    const bin = atob(s)
    const buf = new ArrayBuffer(bin.length)
    const arr = new Uint8Array(buf)
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
    return arr
  }
  const key = await deriveKey(password, fromB64(parsed.salt))
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(parsed.iv) }, key, fromB64(parsed.data))
  const db = JSON.parse(new TextDecoder().decode(plainBuf)) as DAssongDatabase
  if (!db.organisation || !Array.isArray(db.projets)) {
    throw new Error('Contenu de sauvegarde corrompu.')
  }
  return db
}

