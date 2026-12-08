import { generateKeyPairSync } from 'node:crypto'

const { privateKey } = generateKeyPairSync('ed25519')
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' })

process.stdout.write(`MANIFEST_SIGNING_PRIVATE_KEY_PEM_B64='${Buffer.from(pem).toString('base64')}'\n`)
