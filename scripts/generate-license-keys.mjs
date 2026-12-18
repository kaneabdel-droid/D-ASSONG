import crypto from 'crypto'

const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' })
const pubJwk = publicKey.export({ format: 'jwk' })
const privJwk = privateKey.export({ format: 'jwk' })

console.log('=== D-ASSONG ECDSA P-256 LICENSE KEYS ===')
console.log('\n1) Clé publique (à placer dans d-assong-local/lib/license-crypto.ts) :')
console.log(JSON.stringify(pubJwk, null, 2))
console.log('\n2) Clé privée (à placer dans .env.local / Vercel DASSONG_LICENSE_PRIVATE_KEY_JWK) :')
console.log(JSON.stringify(privJwk))

