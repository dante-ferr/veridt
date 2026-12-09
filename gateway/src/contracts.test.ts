import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { classifyRoute, upstreamFor } from './routes'

const services = join(__dirname, '../../services')
const verbs = ['get', 'post', 'put', 'patch', 'delete']
const uuid = '4f0b1a0e-6d2c-4a1e-9b55-0c2a6d9e1f10'

type Spec = { security?: unknown[]; paths: Record<string, Record<string, { security?: unknown[] }>> }

const contracts = readdirSync(services)
  .filter((name) => existsSync(join(services, name, 'openapi.yaml')))
  .map((name) => ({ name, spec: parse(readFileSync(join(services, name, 'openapi.yaml'), 'utf8')) as Spec }))

function operations(spec: Spec) {
  return Object.entries(spec.paths).flatMap(([path, item]) =>
    Object.entries(item)
      .filter(([verb]) => verbs.includes(verb))
      .map(([verb, operation]) => ({ verb: verb.toUpperCase(), path, operation })),
  )
}

// ADR-008: the contract, the gateway and the code have to say the same.
describe('API contracts', () => {
  it('describes a contract for each service that takes calls through the gateway', () => {
    expect(contracts.map((contract) => contract.name).sort()).toEqual(['capture', 'identity', 'payments', 'records'])
  })

  for (const { name, spec } of contracts) {
    describe(name, () => {
      it('lists only routes the gateway lets through, public exactly where the contract says no security', () => {
        for (const { verb, path, operation } of operations(spec)) {
          const url = `/v1${path.replace(/\{[^}]+\}/g, uuid)}`
          const open = (operation.security ?? spec.security ?? []).length === 0
          expect(classifyRoute(verb, url), `${verb} ${url}`).toBe(open ? 'public' : 'protected')
        }
      })

      it('lists every public route of the controllers, and nothing the code lacks', () => {
        const fromCode = routesOf(name)
        const fromContract = operations(spec).map(({ verb, path }) => `${verb} ${normalize(path)}`)
        expect(fromContract.sort()).toEqual(fromCode.sort())
      })
    })
  }

  it('sends each contract route to the service that owns it', () => {
    for (const { name, spec } of contracts) {
      for (const { path } of operations(spec)) {
        if (path === '/keys/manifest') continue
        expect(upstreamFor(`/v1${path.replace(/\{[^}]+\}/g, uuid)}`), path).toBe(name)
      }
    }
  })
})

const normalize = (path: string) => path.replace(/\{[^}]+\}|:[A-Za-z]+/g, '{}')

function routesOf(service: string): string[] {
  const dir = join(services, service, 'src/api')
  return readdirSync(dir)
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    .flatMap((file) => {
      const source = readFileSync(join(dir, file), 'utf8')
      const parts = source.split(/@Controller\(/).slice(1)
      return parts.flatMap((part) => {
        const prefix = /^'([^']*)'/.exec(part)?.[1] ?? ''
        if (prefix.startsWith('internal') || prefix === 'health') return []
        return [...part.matchAll(/@(Get|Post|Put|Patch|Delete)\((?:'([^']*)')?\)/g)].map(
          (match) => `${match[1]!.toUpperCase()} ${normalize(`/${[prefix, match[2]].filter(Boolean).join('/')}`)}`,
        )
      })
    })
}
