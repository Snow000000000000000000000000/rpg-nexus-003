# RPG Nexus online: contas, login com Google e mesa compartilhada

Tempo estimado: 30 a 40 minutos, uma única vez. Não precisa pagar nada nem programar.

## Como funciona

São três peças:

| Peça | Para que serve |
|---|---|
| **GitHub Pages** | Hospeda o site e dá o link que você manda aos jogadores |
| **Supabase** | Guarda contas, campanhas e fichas, e decide quem pode ver o quê |
| **Google Cloud** | Só confirma "esta pessoa é dona deste Gmail" |

Quando alguém clica em **Continuar com o Google**: o site chama o Supabase, o Supabase manda a pessoa ao Google, o Google devolve a confirmação ao Supabase, e o Supabase devolve a pessoa ao seu site já logada. Toda a mecânica de conta já está no código; falta só ligar as três peças.

Anote num bloco de notas, conforme for criando:

1. Endereço do site
2. Project URL do Supabase
3. Publishable key do Supabase
4. Callback URL do Supabase
5. Client ID e Client Secret do Google

## Passo 1: publicar o site (GitHub Pages)

1. Crie uma conta em https://github.com
2. Clique em **New repository**, dê um nome (ex.: `rpg-nexus`), marque **Public** e crie.
3. Na página do repositório, use o link **uploading an existing file**. Extraia o .zip no computador e arraste **os arquivos de dentro da pasta** (não a pasta nem o zip). Clique em **Commit changes**.
4. Vá em **Settings → Pages**. Em **Source**, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`, e salve.
5. Espere alguns minutos. O endereço será `https://SEUUSUARIO.github.io/rpg-nexus/`

**Deu certo se:** o site abre nesse endereço (ainda em "modo local").

## Passo 2: criar o banco (Supabase)

1. Crie uma conta em https://supabase.com e clique em **New project**. Escolha a região de São Paulo e guarde a senha do banco.
2. No menu, abra **SQL Editor**. Abra o arquivo `schema.sql` no Bloco de Notas, copie **tudo**, cole e clique em **Run**. Deve aparecer *Success*.
3. Copie a **Project URL** (botão **Connect** no topo). Ela tem o formato `https://xxxx.supabase.co`
4. Em **Settings → API Keys**, copie a **Publishable key** (começa com `sb_publishable_`).

> A **Secret key** nunca vai para o site nem para o GitHub. Ela ignora todas as proteções.

Se você já tinha rodado o `schema.sql` antes, rode de novo: esta versão permite ao mestre ajustar a Integridade da Alma.

## Passo 3: ligar o site ao banco

No GitHub, abra o `config.js`, clique no lápis, preencha e salve (**Commit changes**):

```js
window.NEXUS_CONFIG = {
  SUPABASE_URL: "https://xxxx.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_..."
};
```

A chave publishable pode ficar pública. Quem protege os dados são as regras criadas pelo `schema.sql`.

**Deu certo se:** ao abrir `SEU-ENDEREÇO/verificar.html`, só o item do Google aparecer com ❌.

## Passo 4: login com Google

### 4.1 Pegar o Callback URL
No Supabase: **Authentication → Sign In / Providers → Google**. Copie o **Callback URL** (termina em `/auth/v1/callback`). Deixe essa aba aberta.

### 4.2 Configurar no Google
1. Abra https://console.cloud.google.com/auth/overview e crie um projeto.
2. Clique em **Get started**: nome do app `RPG Nexus`, seu e-mail de suporte, público **External (Externo)**, seu e-mail de contato. Conclua.
3. Em **Clients → Create client**, escolha **Web application**.
4. Em **Authorized JavaScript origins**, adicione `https://SEUUSUARIO.github.io` (sem o nome do repositório e sem barra no final).
5. Em **Authorized redirect URIs**, cole o **Callback URL** do Supabase.
6. Crie e copie o **Client ID** e o **Client Secret** na hora.
7. Em **Audience**, clique em **Publish app**. Em modo *Testing*, só entram os e-mails cadastrados como testadores.

### 4.3 Voltar ao Supabase
1. Na aba do provedor Google, ative, cole o Client ID e o Client Secret e salve.
2. Em **Authentication → URL Configuration**:
   - **Site URL:** `https://SEUUSUARIO.github.io/rpg-nexus/`
   - **Redirect URLs:** `https://SEUUSUARIO.github.io/rpg-nexus/**`

**Deu certo se:** o `verificar.html` mostrar tudo com ✅.

## Passo 5: testar com duas contas

1. Entre com o seu Google e crie uma campanha (você é o mestre).
2. Crie um convite em **Jogadores → Convidar**.
3. Abra o link numa **janela anônima** e entre com outro Gmail.
4. Crie um personagem, leve para a mesa e confira se ele aparece no Escudo do Mestre.

## Se algo der errado

| O que aparece | Causa provável | O que fazer |
|---|---|---|
| `redirect_uri_mismatch` | URI diferente no Google | Cole de novo o Callback URL, sem espaços |
| Depois do login vai para `localhost:3000` | Site URL não foi preenchida | Refaça o passo 4.3 |
| `provider is not enabled` | Google desligado no Supabase | Ative e salve |
| Só você consegue entrar | App em modo *Testing* | **Publish app** no Google |
| Site continua em "modo local" | `config.js` vazio ou antigo | Confira o arquivo e recarregue com Ctrl+F5 |
| Tudo parou depois de dias sem jogar | Projeto gratuito pausado | Reative no painel do Supabase |

Ignore o campo de usuário e senha da tela de entrada e use só o botão do Google.

## O que se adapta a cada sistema

- **Regras:** o botão abre as do sistema da ficha ou campanha que está na tela.
- **Feiticeiros & Maldições:** livro completo em quatro partes com busca; no Escudo do Mestre há PV, PE, Integridade da Alma, Atenção, Iniciativa, Portas da Morte, descansos e tabela de CD.
- **Vale Oculto:** consulta rápida, vida, P/N e defesa.
