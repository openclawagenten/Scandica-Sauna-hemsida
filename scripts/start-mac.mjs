import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const local = join(realpathSync(homedir()), '.scandica-sauna')
const keyFile = join(local, 'saljarnyckel.json')
const stateFile = join(local, 'installation.json')
const wrangler = join(root, 'node_modules/.bin/wrangler')
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const save = (file, value, flag = 'wx') =>
  writeFileSync(file, JSON.stringify(value) + '\n', { mode: 0o600, flag })
const check = (ok, message) => { if (!ok) throw new Error(message) }

function run(bin, args, { quiet = false, optional = false, env = {} } = {}) {
  const result = spawnSync(bin, args, {
    cwd: root, encoding: 'utf8', env: { ...process.env, ...env },
    stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit'
  })
  if (result.status === 0) return quiet ? result.stdout.trim() : true
  if (optional) return null
  if (quiet && result.stderr) console.error(result.stderr.trim())
  throw new Error('Kunde inte köra ' + [bin, ...args].join(' ') + '.')
}

async function ask(text) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  try { return (await prompt.question(text + ' ')).trim() }
  finally { prompt.close() }
}

async function confirm(text) {
  check((await ask(text + ' Skriv JA för att fortsätta.')).toUpperCase() === 'JA', 'Du har avbrutit.')
}

async function selectAccount() {
  const who = () => run(wrangler, ['whoami', '--json'], { quiet: true, optional: true })
  let info = who()
  if (!info) {
    run(wrangler, ['login'])
    info = who()
  }
  const accounts = info && JSON.parse(info).accounts
  check(accounts?.length, 'Inget Cloudflare-konto hittades. Kontrollera din inloggning.')
  if (accounts.length === 1) return accounts[0]
  accounts.forEach((item, i) => console.log(i + 1, item.name, item.id))
  const account = accounts[Number(await ask('Ange numret för rätt Cloudflare-konto.')) - 1]
  check(account, 'Ogiltigt kontonummer.')
  return account
}

// Endast avsedda tillgångar får hamna i den offentliga webbplatsen.
function validatePublic() {
  check(lstatSync('public').isDirectory(), 'Kontrollera mappen public.')
  for (const file of readdirSync('public', { recursive: true })) {
    const entry = lstatSync(join('public', file))
    check(!entry.isSymbolicLink(), 'Ta bort symboliska länkar från public.')
    if (!entry.isFile() || file.endsWith('.DS_Store')) continue
    check(!file.split('/').some(part => part.startsWith('.')) && /^(_headers|.*\.(webp|svg|png|woff2?|txt))$/.test(file),
      'Kontrollera mappen public. Filerna i den publiceras på webben.')
  }
}

function nextSteps(repo) {
  console.log('\nGitHub-projektet finns på https://github.com/' + repo)
  console.log('Öppna Finder, tryck ⌘⇧G och klistra in sökvägen till säljarnyckeln.')
  console.log(keyFile)
  console.log('Spara värdet för SAUNA_ADMIN_KEY i en lösenordshanterare. Dela aldrig filen.')
  console.log('Öppna Workers & Pages → scandica-sauna → Settings → Build i Cloudflare.')
  console.log('Anslut GitHub-projektet, välj grenen main och spara följande kommandon.')
  console.log('Build command     npm run build\nDeploy command    npm run release')
  console.log('Testa offertformuläret och kontrollera att mejlet kommer fram innan du ansluter domänen.')
}

async function main() {
  process.chdir(root)
  const [major, minor] = process.versions.node.split('.').map(Number)
  check(major > 22 || major === 22 && minor >= 13, 'Installera Node.js 22.13 eller senare från nodejs.org.')
  check(process.stdin.isTTY && process.stdout.isTTY, 'Kör node scripts/start-mac.mjs direkt i Terminal.')
  check(run('npm', ['--version'], { quiet: true, optional: true }), 'Installera Node.js och npm från nodejs.org.')
  check(local !== root && !local.startsWith(root + '/'), 'Packa upp projektet i en egen mapp.')
  check(!readdirSync(root).some(f => /^\.(env|dev\.vars)/.test(f)), 'Använd den uppackade mappen utan lokala miljöfiler.')
  if (!existsSync(local)) mkdirSync(local, { mode: 0o700 })
  const dir = lstatSync(local)
  check(dir.isDirectory() && dir.uid === process.getuid() && !(dir.mode & 0o077), 'Kontrollera behörigheten för ' + local)
  let state = existsSync(stateFile) ? read(stateFile) : null
  check(state ? state.root === root : !existsSync(keyFile), 'En tidigare installation finns i ' + local + '. Använd den ursprungliga projektmappen.')
  if (state?.complete) return nextSteps(state.repo)
  validatePublic()
  console.log('Webbplatsen finns på GitHub i openclawagenten/Scandica-Sauna-hemsida.')
  console.log('Guiden installerar projektets paket och öppnar Cloudflare-inloggningen vid behov.')
  console.log('Guiden publicerar webbplatsen öppet på Cloudflare och skapar en D1-databas i EU.')
  console.log('Namnet blir scandica-sauna. Din domän ändras inte.')
  console.log('Guiden väljer ingen betalplan. Gratisplanen har gränser och ett befintligt betalavtal kan medföra kostnader.')
  await confirm('Vill du starta guiden?')
  run('npm', ['ci'])
  const account = await selectAccount()
  const repo = 'openclawagenten/Scandica-Sauna-hemsida'
  check(!state || (state.repo === repo && state.account === account.id), 'Välj samma Cloudflare-konto som vid förra försöket.')
  await confirm('Publicera på Cloudflare-kontot ' + account.name + ' (' + account.id + ')?')
  if (!state) {
    state = { root, repo, account: account.id }
    save(stateFile, state)
  }
  if (!state.keySaved) {
    save(keyFile, { SAUNA_ADMIN_KEY: randomBytes(32).toString('hex') })
    state.keySaved = true
    save(stateFile, state, 'w')
  }
  const key = lstatSync(keyFile)
  check(key.isFile() && key.uid === process.getuid() && !(key.mode & 0o077)
    && /^\{"SAUNA_ADMIN_KEY":"[a-f0-9]{64}"\}$/.test(readFileSync(keyFile, 'utf8').trim()), 'Kontrollera nyckelfilen i ' + local)
  run('npm', ['run', 'deploy'], { env: {
    CLOUDFLARE_ACCOUNT_ID: account.id, SCANDICA_NEW_INSTALL: '1', SCANDICA_SECRETS_FILE: keyFile
  } })
  state.complete = true
  save(stateFile, state, 'w')
  nextSteps(repo)
}

main().catch(error => {
  console.error('\nGuiden stannade. ' + error.message)
  if (existsSync(stateFile)) console.error('Behåll projektmappen och ' + local + '. Kontrollera vad som har skapats innan du fortsätter.')
  process.exitCode = 1
})
