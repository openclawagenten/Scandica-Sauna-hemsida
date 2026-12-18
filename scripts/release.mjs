import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve, sep } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'

const root = resolve(import.meta.dirname, '..')
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const check = (condition, message) => { if (!condition) throw Error(message) }
const initial = process.env.SCANDICA_NEW_INSTALL === '1'
const secrets = process.env.SCANDICA_SECRETS_FILE
const account = process.env.CLOUDFLARE_ACCOUNT_ID
const env = { ...process.env, NO_COLOR: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' }

function cli(args, mode = 'run') {
  const capture = mode === 'read' || mode === 'probe'
  const result = spawnSync(process.execPath, [join(root,'node_modules/wrangler/bin/wrangler.js'), ...args], {
    cwd: root, env, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
    stdio: capture ? ['ignore','pipe','pipe'] : mode === 'migrate' ? ['ignore','inherit','inherit'] : 'inherit'
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    const report = (result.stdout || '') + (result.stderr || '')
    // Missing Worker is distinct from authentication, permissions and transport failures.
    if (mode === 'probe' && /(?:code[\s":=]+|\[)(10007|10090)\b/i.test(report)) return null
    if (capture) console.error(report.slice(-1400))
    throw Error('Cloudflare kunde inte genomföra ' + args.slice(0,2).join(' ') + '.')
  }
  return capture ? JSON.parse(result.stdout) : undefined
}

async function release() {
  process.chdir(root)
  const config = read('wrangler.jsonc')
  const db = config.d1_databases[0]
  const database = db.database_name
  check(existsSync('dist/index.html'), 'Kör npm run build först.')
  check(config.name === 'scandica-sauna' && database === config.name && db.binding === 'DB', 'Kontrollera namnen i wrangler.jsonc.')
  check(!process.env.WORKERS_CI_BRANCH || process.env.WORKERS_CI_BRANCH === 'main', 'Endast main får publicera i produktion.')
  check(!secrets || initial, 'Säljarnyckeln läses bara vid den första installationen.')
  let receipt
  if (initial) {
    check(/^[0-9a-f]{32}$/i.test(account || ''), 'Kontrollera valt Cloudflare-konto.')
    check(secrets && isAbsolute(secrets) && !realpathSync(secrets).startsWith(realpathSync(root) + sep), 'Nyckeln ska sparas utanför projektet.')
    const file = lstatSync(secrets)
    check(file.isFile() && file.uid === process.getuid() && !(file.mode & 0o077), 'Skydda nyckelfilen med behörighet 600.')
    const values = read(secrets)
    check(Object.keys(values).length === 1 && /^[a-f0-9]{64}$/.test(values.SAUNA_ADMIN_KEY || ''), 'Ogiltig nyckelfil.')
    receipt = join(dirname(secrets),'d1-' + account + '.json')
  }
  const deployments = cli(['deployments','list','--name',config.name,'--json'],'probe')
  if (initial) check(deployments === null, 'Denna Worker finns redan. Inget skrivs över. Kontrollera din befintliga installation i Cloudflare.')
  else check(Array.isArray(deployments) && deployments.length, 'Det finns ingen aktiv installation att uppdatera. Börja med startguiden.')
  const lookup = () => {
    const rows = cli(['d1','list','--json'],'read')
    check(Array.isArray(rows),'Ogiltigt svar från Cloudflare D1.')
    return rows.find(row => row.name === database)
  }
  let target = lookup()
  if (initial && target) {
    check(existsSync(receipt) && read(receipt).id === target.uuid, 'En annan databas har redan det här namnet. Ingen ändring gjordes.')
  } else if (initial) {
    check(!existsSync(receipt), 'Den tidigare databasen saknas. Kontrollera D1 i Cloudflare.')
    cli(['d1','create',database,'--jurisdiction','eu','--update-config=false'])
    for (let attempt=0;attempt<5 && !target;attempt++){
      if (attempt) await pause(1200)
      target = lookup()
    }
    if (target?.uuid) writeFileSync(receipt, JSON.stringify({id:target.uuid}), {mode:0o600,flag:'wx'})
  }
  check(/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(target?.uuid || ''), 'D1-databasen hittades inte. Kontrollera ditt konto.')
  check(!process.env.SCANDICA_D1_ID || process.env.SCANDICA_D1_ID === target.uuid, 'Databasens id stämmer inte.')
  check(!target.jurisdiction || target.jurisdiction === 'eu', 'Kontrollera att rätt D1-databas i EU används.')
  db.database_id = target.uuid
  config.secrets = {required:['SAUNA_ADMIN_KEY']}
  const file = 'wrangler.live-' + process.pid + '.json'
  writeFileSync(file, JSON.stringify(config), {mode:0o600,flag:'wx'})
  try {
    cli(['d1','migrations','apply',db.binding,'--remote','--config',file],'migrate')
    cli(['deploy','--config',file,...(initial ? ['--secrets-file',secrets] : [])])
  } finally { rmSync(file,{force:true}) }
}

release().catch(error=>{console.error(error.message);process.exitCode=1})
