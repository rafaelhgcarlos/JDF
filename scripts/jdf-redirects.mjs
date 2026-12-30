import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { mkdir, writeFile, readFile, rename } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { createHash } from 'node:crypto'

const listName = 'jdf_redirects'
const phase = 'http_request_redirect'
const target = 'https://jdfmateriais.com.br/'
const hosts = ['www.jdfmateriais.com.br', 'jdf-materiais.pages.dev']
const redirects = hosts.map(host => ({
  source_url: host + '/', target_url: target, status_code: 301,
  preserve_query_string: true, include_subdomains: false,
  subpath_matching: true, preserve_path_suffix: true,
}))
const rule = {
  description: 'JDF | Domínio principal',
  enabled: true, action: 'redirect',
  expression: 'http.request.full_uri in $' + listName,
  action_parameters: { from_list: { name: listName, key: 'http.request.full_uri' } },
}
const entrypoint = '/rulesets/phases/' + phase + '/entrypoint'
const lists = '/rules/lists'
const isId = value => /^[a-f0-9]{32}$/i.test(value)
const mode = process.argv[2] || '--apply'
const stateDir = '.wrangler/jdf-redirects'
const report = stateDir + '/status.json'
const messages = []
let account, token, receipt, changes

async function secureInput(name) {
  if (process.env[name]) return process.env[name].trim()
  if (!process.stdin.isTTY) throw new Error('Use um terminal interativo para fornecer ' + name)
  const output = new Writable({ write(_chunk, _encoding, done) { done() } })
  const prompt = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 })
  process.stdout.write(name + ' (entrada oculta) > ')
  try {
    return (await prompt.question('')).trim()
  } finally {
    prompt.close()
    process.stdout.write('\n')
  }
}

async function log(message) {
  console.log(message)
  messages.push(message)
  await writeFile(report, JSON.stringify({ mode, messages }, null, 2))
}

async function api(method, path, body) {
  const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + account + path, {
    method, redirect: 'error', signal: AbortSignal.timeout(25000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await response.json()
  if (method === 'GET' && path === entrypoint && response.status === 404 &&
    data.errors?.some(error => error.code === 10003)) return { result: null }
  if (!response.ok || !data.success) {
    const codes = (data.errors ?? []).map(error => Number(error.code)).filter(Number.isFinite)
    throw new Error('API ' + method + ' ' + path + ' HTTP ' + response.status + ' (' + codes.join(', ') + ')')
  }
  return data
}

async function items(id) {
  const all = []
  let cursor
  do {
    const query = new URLSearchParams({ per_page: '100' })
    if (cursor) query.set('cursor', cursor)
    const data = await api('GET', lists + '/' + id + '/items?' + query)
    all.push(...data.result)
    cursor = data.result_info?.cursors?.after
  } while (cursor)
  return all
}

async function waitForOperation(result) {
  if (!isId(result.operation_id)) throw new Error('Operação assíncrona sem identificador válido.')
  const path = lists + '/bulk_operations/' + result.operation_id
  for (let attempt = 0; attempt < 60; attempt++) {
    const { result: operation } = await api('GET', path)
    if (operation.status === 'completed') return
    if (operation.status === 'failed') throw new Error('A operação da lista falhou.')
    await delay(2000)
  }
  throw new Error('Operação ainda pendente. Consulte a lista antes de repetir.')
}

function matches(actual, expected) {
  return Object.entries(expected).every(([key, value]) =>
    key === 'target_url' || key === 'source_url' ? actual[key]?.replace(/\/$/, '') === value.slice(0, -1) : actual[key] === value)
}

function inspectRules(set) {
  const rules = set?.rules ?? []
  const candidates = rules.filter(r => r.action_parameters?.from_list?.name === listName ||
    r.expression?.includes('$' + listName))
  if (candidates.length > 1) throw new Error('Mais de uma regra usa a lista da JDF.')
  const existing = candidates[0]
  if (existing && (existing.action !== rule.action || existing.expression !== rule.expression ||
    existing.action_parameters?.from_list?.key !== rule.action_parameters.from_list.key ||
    existing.action_parameters?.from_list?.name !== listName)) {
    throw new Error('Regra personalizada encontrada. A execução foi interrompida para preservar seu escopo.')
  }
  return existing
}

async function save() {
  await writeFile(receipt + '.tmp', JSON.stringify(changes, null, 2))
  await rename(receipt + '.tmp', receipt)
}

async function inspect() {
  const [listData, rulesData] = await Promise.all([api('GET', lists), api('GET', entrypoint)])
  const list = listData.result.find(item => item.name === listName)
  if (list && list.kind !== 'redirect') throw new Error('O nome da lista já pertence a outro tipo.')
  const set = rulesData.result
  const existing = inspectRules(set)
  const entries = list ? await items(list.id) : []
  const missing = redirects.filter(expected => !entries.some(item => {
    const actual = item.redirect
    return actual && matches(actual, expected)
  }))
  if (entries.length !== redirects.length - missing.length) {
    throw new Error('A lista tem entradas extras ou divergentes. A ativação poderia afetar outros endereços.')
  }
  await log('Listas da conta ' + listData.result.length + ' | Regras da fase ' + (set?.rules?.length ?? 0) +
    ' | Entradas da JDF ' + entries.length + ' | Regra ' + (existing ? existing.enabled ? 'ativa' : 'desativada' : 'ausente'))
  return { list, set, existing, missing, entries }
}

async function apply() {
  let { list, set, existing, missing } = await inspect()
  if (mode === '--check') return
  if (!missing.length && existing?.enabled) return log('Configuração já ativa. Nenhuma alteração.')
  if (!list) {
    list = (await api('POST', lists, { name: listName, kind: 'redirect', description: rule.description })).result
    changes.createdList = list.id
    await save()
    await log('Lista criada ' + list.id)
  }
  if (missing.length) {
    const path = lists + '/' + list.id + '/items'
    const { result } = await api('POST', path, missing.map(redirect => ({ redirect })))
    await waitForOperation(result)
    const current = await inspect()
    if (current.missing.length || current.list.id !== list.id) throw new Error('A lista ainda não corresponde à configuração solicitada.')
    changes.added = [...(changes.added ?? []), ...current.entries.filter(item =>
      missing.some(expected => matches(item.redirect, expected))).map(item => item.id)]
    await save()
    await log('Entradas adicionadas ' + missing.length)
    set = current.set
    existing = current.existing
  }
  if (!existing) {
    const result = set
      ? await api('POST', '/rulesets/' + set.id + '/rules', rule)
      : await api('POST', '/rulesets', { name: 'Bulk Redirects', kind: 'root', phase, rules: [rule] })
    const created = inspectRules(result.result)
    if (!created?.enabled) throw new Error('A regra criada não foi confirmada.')
    changes.createdRule = created.id
    changes.ruleset = result.result.id
    await save()
    await log('Regra criada ' + created.id + ' | Ruleset ' + changes.ruleset)
  } else if (!existing.enabled) {
    await api('PATCH', '/rulesets/' + set.id + '/rules/' + existing.id, { enabled: true })
    changes.enabledRule = existing.id
    changes.ruleset = set.id
    await save()
    await log('Regra habilitada ' + existing.id)
  }
  const verified = await inspect()
  if (!verified.existing?.enabled || verified.missing.length) throw new Error('A leitura final da API divergiu do esperado.')
  await log('Configuração confirmada pela API.')
}

async function rollback() {
  const { list, set, existing, entries } = await inspect()
  if (!Object.keys(changes).length) throw new Error('Sem registro local de alterações para reverter.')
  const ruleId = changes.createdRule || changes.enabledRule
  if (ruleId) {
    if (existing?.id !== ruleId || set.id !== changes.ruleset) throw new Error('A regra mudou desde a aplicação.')
    const path = '/rulesets/' + set.id + '/rules/' + ruleId
    if (changes.createdRule) await api('DELETE', path)
    else await api('PATCH', path, { enabled: false })
    delete changes.createdRule
    delete changes.enabledRule
    delete changes.ruleset
    await save()
    await log('Regra restaurada.')
  }
  if (changes.added?.length) {
    if (!list || !changes.added.every(id => entries.some(item => item.id === id))) throw new Error('As entradas da lista mudaram.')
    const { result } = await api('DELETE', lists + '/' + list.id + '/items', { items: changes.added.map(id => ({ id })) })
    await waitForOperation(result)
    delete changes.added
    await save()
    await log('Entradas desta execução removidas.')
  }
  if (changes.createdList) {
    if (list?.id !== changes.createdList || (await items(list.id)).length) throw new Error('A lista não está vazia ou mudou.')
    await api('DELETE', lists + '/' + list.id)
    delete changes.createdList
    await save()
    await log('Lista criada pela execução removida.')
  }
  await log('Reversão concluída.')
}

async function main() {
  if (!['--apply', '--check', '--rollback'].includes(mode)) throw new Error('Modo inválido.')
  await mkdir(stateDir, { recursive: true })
  await log('Aguardando credenciais no terminal local.')
  account = await secureInput('CLOUDFLARE_ACCOUNT_ID')
  if (!isId(account)) throw new Error('Identificador de conta inválido.')
  token = await secureInput('CLOUDFLARE_API_TOKEN')
  if (!token) throw new Error('Token ausente.')
  receipt = stateDir + '/' + createHash('sha256').update(account).digest('hex') + '.json'
  try {
    changes = JSON.parse(await readFile(receipt, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    changes = {}
  }
  if (mode === '--rollback') await rollback()
  else await apply()
  await log('Fim.')
}

main().catch(async error => {
  const message = error instanceof Error && !error.code && !error.cause && !error.message.includes(token || '\0')
    ? error.message : 'Falha ao consultar a API ou gravar o estado local.'
  await log('Erro. ' + message)
  process.exitCode = 1
})
