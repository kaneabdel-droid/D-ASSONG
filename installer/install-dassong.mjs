#!/usr/bin/env node
import fs from 'fs'
import os from 'os'
import path from 'path'
import readline from 'readline'
import { execSync } from 'child_process'

const platform = os.platform() // 'win32' | 'darwin' | 'linux'
const home = os.homedir()

const defaultDir =
  platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'D-ASSONG')
    : platform === 'darwin'
      ? path.join(home, 'Applications', 'D-ASSONG')
      : path.join(home, 'D-ASSONG')

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const ask = (q) => new Promise((resolve) => rl.question(q, (ans) => resolve(ans.trim())))

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) copyDir(s, d)
    else fs.copyFileSync(s, d)
  }
}

async function main() {
  console.log('======================================================')
  console.log('   INSTALLATION DE D-ASSONG (Suite DembaSolution)     ')
  console.log('   Gestion Associations & ONG — SYCEBNL Normal & SMT  ')
  console.log('======================================================\n')

  const dirAns = await ask(`Répertoire d'installation [${defaultDir}] : `)
  const installDir = dirAns ? path.resolve(dirAns) : defaultDir

  console.log('\nOù placer le raccourci de lancement ?')
  console.log('  1. Bureau + Menu Applications / Démarrer (Recommandé)')
  console.log('  2. Bureau uniquement')
  console.log('  3. Aucun raccourci')
  const scAns = (await ask('Votre choix [1] : ')) || '1'
  rl.close()

  const bundleSrc = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), 'app-bundle')
  if (!fs.existsSync(path.join(bundleSrc, 'server.js'))) {
    console.error('\n[ERREUR] Bundle standalone introuvable dans app-bundle/. Exécutez d’abord build-installers.ps1.')
    process.exit(1)
  }

  console.log(`\n-> Installation dans ${installDir} ...`)
  copyDir(bundleSrc, installDir)

  // Créer le script de lancement natif
  const url = 'http://127.0.0.1:3011/app'
  if (platform === 'win32') {
    const launcher = path.join(installDir, 'Lancer-D-ASSONG.bat')
    fs.writeFileSync(
      launcher,
      `@echo off\r\ncd /d "${installDir}"\r\nset PORT=3011\r\nset HOSTNAME=127.0.0.1\r\nstart "" /B node server.js\r\ntimeout /t 2 /nobreak >nul\r\nstart "" "${url}"\r\n`
    )
    if (scAns === '1' || scAns === '2') {
      const desktop = path.join(home, 'Desktop')
      if (fs.existsSync(desktop)) {
        fs.copyFileSync(launcher, path.join(desktop, 'D-ASSONG.bat'))
      }
    }
    if (scAns === '1') {
      const startMenu = path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs')
      if (fs.existsSync(startMenu)) {
        fs.copyFileSync(launcher, path.join(startMenu, 'D-ASSONG.bat'))
      }
    }
  } else {
    const launcher = path.join(installDir, 'lancer-dassong.sh')
    const openCmd = platform === 'darwin' ? 'open' : 'xdg-open'
    fs.writeFileSync(
      launcher,
      `#!/usr/bin/env bash\ncd "${installDir}"\nPORT=3011 HOSTNAME=127.0.0.1 node server.js &\nsleep 2\n${openCmd} "${url}" >/dev/null 2>&1 || true\nwait\n`
    )
    fs.chmodSync(launcher, 0o755)

    if (platform === 'linux') {
      const desktopEntry = `[Desktop Entry]\nType=Application\nName=D-ASSONG\nComment=Gestion Associations & ONG (SYCEBNL)\nExec=${launcher}\nTerminal=false\nCategories=Office;Finance;\n`
      if (scAns === '1' || scAns === '2') {
        const desk = path.join(home, 'Desktop', 'D-ASSONG.desktop')
        if (fs.existsSync(path.dirname(desk))) {
          fs.writeFileSync(desk, desktopEntry)
          fs.chmodSync(desk, 0o755)
        }
      }
      if (scAns === '1') {
        const apps = path.join(home, '.local', 'share', 'applications')
        fs.mkdirSync(apps, { recursive: true })
        fs.writeFileSync(path.join(apps, 'd-assong.desktop'), desktopEntry)
      }
    } else if (platform === 'darwin' && (scAns === '1' || scAns === '2')) {
      const desk = path.join(home, 'Desktop', 'D-ASSONG.command')
      fs.copyFileSync(launcher, desk)
      fs.chmodSync(desk, 0o755)
    }
  }

  console.log('\n[OK] D-ASSONG est installé et prêt !')
  console.log(`Lancez-le depuis votre raccourci ou via : ${installDir}`)
  try {
    if (platform === 'win32') execSync(`cmd /c start "" "${path.join(installDir, 'Lancer-D-ASSONG.bat')}"`, { stdio: 'ignore' })
  } catch {}
}

main()

