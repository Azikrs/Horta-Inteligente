const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');
const caminho = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

module.exports = {
  packagerConfig: {
    asar: true,
    win32metadata: { ProductName: 'Éden', FileDescription: 'Éden' },
    icon: caminho.join(__dirname, 'recursos', 'icone-eden'),
    afterCopy: [(pasta, _versao, _plataforma, _arquitetura, terminar) => {
      const resultado = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: __dirname, encoding: 'utf8', windowsHide: true });
      const commit = resultado.stdout?.trim();
      if (!/^[0-9a-f]{40}$/.test(commit ?? '')) return terminar();
      fs.writeFile(caminho.join(pasta, 'checkpoint-build.json'), JSON.stringify({ commit }), terminar);
    }],
    // Mantém builds, metadados do Git e músicas pessoais fora do ASAR. As
    // dependências de produção continuam sendo coletadas normalmente pelo Forge.
    ignore: [
      /^[/\\]out(?:[/\\]|$)/,
      /^[/\\]\.git(?:[/\\]|$)/,
      /^[/\\](?:Horta_Entrega_Final_v2|Botanical_Sanctuary_Codex|documentacao-visual|renderizacao-santuario|producao)(?:[/\\]|$)/,
      // A Montagem usa os renders em apresentacao e o módulo experiencia. As
      // cenas WebGL e os renders anteriores ficam disponíveis no repositório.
      /^[/\\]recursos[/\\]experiencia(?:[/\\]|$)/,
      /^[/\\]santuario-3d[/\\](?:studio[/\\])?[^/\\]+\.js$/,
      /^[/\\]recursos[/\\]origin[/\\](?:entrada-texto\.wav|nature-logo\.mp3)$/,
      // A biblioteca musical é externa e nunca acompanha o executável.
      /^[/\\]musicas(?:[/\\]|$)/i,
      /^[/\\]ferramentas(?:[/\\]|$)/,
      /^[/\\]testes(?:[/\\]|$)/,
      /^[/\\](?:README\.md|PROGRESSO\.md|CORE_AUDITORIA\.md|AGENTS\.md|verificar-projeto\.js|\.gitignore|\.gitattributes)$/,
    ],
  },
  // SerialPort já inclui binários Node-API compatíveis com Node e Electron.
  // Preservá-los evita exigir compilador C++ para iniciar o aplicativo.
  rebuildConfig: { ignoreModules: ['@serialport/bindings-cpp'] },
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'Eden',
        title: 'Éden',
        setupIcon: caminho.join(__dirname, 'recursos', 'icone-eden.ico'),
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin'],
    },
    {
      name: '@electron-forge/maker-deb',
      config: {},
    },
    {
      name: '@electron-forge/maker-rpm',
      config: {},
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {},
    },
    // Fuses are used to enable/disable various Electron functionality
    // at package time, before code signing the application
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};
