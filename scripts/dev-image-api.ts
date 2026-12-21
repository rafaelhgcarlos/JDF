import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { parseEnv } from 'node:util'
import { loadEnv } from 'vite'
import type { Plugin } from 'vite'
import { onRequest } from '../functions/api/images'

const bindingNames = ['FIREBASE_PROJECT_ID', 'FIREBASE_WEB_API_KEY', 'IMAGEKIT_PRIVATE_KEY']

export function devImageApi(): Plugin {
  return {
    name: 'jdf-image-api',
    apply: 'serve',
    configureServer({ config, middlewares }) {
      const varsPath = join(config.root, '.dev.vars')
      const localVars = existsSync(varsPath) ? parseEnv(readFileSync(varsPath, 'utf8')) : {}
      const env = { ...loadEnv(config.mode, config.envDir, bindingNames), ...localVars }
      const bindings = {
        FIREBASE_PROJECT_ID: env.FIREBASE_PROJECT_ID,
        FIREBASE_WEB_API_KEY: env.FIREBASE_WEB_API_KEY,
        IMAGEKIT_PRIVATE_KEY: env.IMAGEKIT_PRIVATE_KEY,
      }

      // Executa a mesma função do Pages com as variáveis privadas do servidor.
      middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/images') {
          next()
          return
        }

        try {
          const headers = new Headers()
          for (let index = 0; index < req.rawHeaders.length; index += 2) {
            headers.append(req.rawHeaders[index]!, req.rawHeaders[index + 1]!)
          }
          const method = req.method ?? 'GET'
          const url = new URL(req.url, 'http://localhost')
          const init: RequestInit & { duplex: 'half' } = {
            method,
            headers,
            duplex: 'half',
            // O Node e a lib DOM declaram tipos distintos para o mesmo Web Stream.
            body: method === 'GET' || method === 'HEAD' ? undefined : Readable.toWeb(req) as unknown as ReadableStream<Uint8Array>,
          }
          const response = await onRequest({ request: new Request(url, init), env: bindings })
          const body = Buffer.from(await response.arrayBuffer())
          res.statusCode = response.status
          response.headers.forEach((value, name) => res.setHeader(name, value))
          res.end(body)
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify({ error: 'Não foi possível processar a solicitação de imagem.' }))
        }
      })
    },
  }
}
