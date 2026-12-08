# HOSTSTORM Mail

Cliente desktop de e-mail baseado no código GPLv3 do Mailspring **1.26.2** (commit `4de23b01338843c07615238d12de1931ff54680c`). Preserva o layout e o motor local de sincronização IMAP/SMTP, com identidade HOSTSTORM, idioma inicial pt-BR e configuração automática dos domínios hospedados.

O usuário escolhe **HOSTSTORM** e informa nome, endereço e senha da caixa. O cliente reconhece o MX `mail.hoststorm.com.br` ou consulta, por HTTPS validado, o domínio em `https://painel.hoststorm.com.br/api/mail/config`. Preenche IMAP 993/TLS, SMTP 587/STARTTLS e login com endereço completo. A descoberta nunca envia senha ou nome da caixa; só o domínio é enviado ao endpoint central. O teste SMTP autentica sem enviar uma mensagem. Outros provedores continuam com suas configurações normais/manuais. Um site hospedado cujo e-mail usa outro provedor não é presumido como uma caixa HOSTSTORM.

Mensagens, pastas, contas, pesquisa, composição HTML e anexos usam a implementação local do upstream. Os dados do aplicativo ficam em perfil independente `HOSTSTORM-Mail`, preservando qualquer perfil Mailspring existente. As credenciais usam `safeStorage` do Electron/criptografia do sistema, sem fallback em texto simples. Nenhuma chave administrativa do painel ou Brevo está no aplicativo.

Os serviços externos e integrações pagos do upstream não são recriados por esta integração de hospedagem. Os avisos e a licença originais são preservados. Consulte [HOSTSTORM-NOTICES.txt](HOSTSTORM-NOTICES.txt). Atualizações automáticas do Mailspring e envio de diagnósticos aos servidores originais estão desativados, evitando substituir esta edição pelo aplicativo original.

<a id="compilar-e-testar"></a>

## Como configurar sua conta

1. Feche a versão anterior do aplicativo e execute o instalador da atualização. As contas já cadastradas continuam no mesmo perfil.
2. Para adicionar uma conta, escolha **HOSTSTORM**, informe seu nome, o endereço de e-mail completo e a senha da caixa.
3. O aplicativo detecta os servidores automaticamente. Para configuração manual, use `mail.hoststorm.com.br`, IMAP **993 com SSL/TLS** e SMTP **587 com STARTTLS**; o usuário é o endereço completo.
4. A senha é da caixa de e-mail. O aplicativo não precisa de chaves administrativas nem da chave do Brevo.

A pasta auxiliar antiga aparece como **HOSTSTORM** nesta versão, preservando as mensagens e o caminho que já existem no servidor.

## Desenvolvimento

Use Node 22+, Git e as ferramentas C++ do Visual Studio em uma máquina de desenvolvimento isolada. Execute, nesta ordem:

```sh
npm install
node scripts/hoststorm-brand.js
node --test hoststorm-tests/discovery.test.js
npm run build -- --skip-installers
node scripts/hoststorm-engine.cjs app/dist/HOSTSTORM-Mail-win32-x64
node app/build/create-signed-windows-installer.js
node scripts/hoststorm-smoke.cjs
```

O script padrão do upstream baixa o Mailsync Windows correspondente ao submódulo fixado e compila os módulos nativos para a versão de Electron indicada no projeto. O motor GPL permanece inalterado e recebe o nome de componente `mailspring-sync.exe`, exigido pela verificação de caminho do upstream; o executável principal continua `HOSTSTORM-Mail.exe`. Para executar o código em desenvolvimento após instalar dependências, rode também `node scripts/hoststorm-engine.cjs app`.

O workflow **HOSTSTORM Mail Windows** compila num runner descartável, com token somente de leitura, sem credenciais da hospedagem. Testa a descoberta e a inicialização real do app empacotado e produz instalador, ZIP portátil, screenshot e hashes SHA-256. O instalador inicial não possui certificado comercial de assinatura de código; uma assinatura válida poderá ser configurada para distribuição posterior. O workflow não publica uma release automaticamente.

Código original e créditos: [Mailspring](https://github.com/Foundry376/Mailspring) e [Mailspring-Sync](https://github.com/Foundry376/Mailspring-Sync). GNU GPLv3.

## Identidade visual 1.0.1

Logomarca fornecida pela HOSTSTORM, com emblema adaptado para os ícones de aplicativo, instalador e área de notificações. Os tamanhos em `branding/icons` e `branding/tray` são variantes de exportação da mesma marca; `scripts/hoststorm-brand.js` monta os PNGs e ICOs sem dependências extras. As notificações mantêm indicadores distintos para mensagens não lidas e novas.

O título principal e o título de leitura usam HOSTSTORM Mail. A pasta auxiliar legada é exibida como HOSTSTORM, preservando o caminho IMAP e as mensagens existentes. Novas contas HOSTSTORM usam a pasta auxiliar HOSTSTORM. Avisos de licença e nomes dos serviços externos dos autores originais permanecem identificados corretamente.
