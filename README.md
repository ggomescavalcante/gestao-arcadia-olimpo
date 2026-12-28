# Calendário de Gestão — A.A.A. Arcádia (Chapa Olimpo)

Painel dinâmico de controle da **Vice-Diretoria / Chapa Olimpo** — **Direito ⚖️ & Odontologia 🦷 (UPE Campus Arcoverde)**.

Funciona **100% no navegador** e pode operar em dois modos:
- **Modo Local:** salva no navegador atual (`localStorage`).
- **Modo Tempo Real (Firebase):** login restrito da diretoria (Google + E-mail/Senha) com sincronização instantânea entre celulares e computadores via **Cloud Firestore**, tudo **100% gratuito** (plano Spark).

---

## Parte 1 — Ativar o Firebase (100% grátis, sem cartão)

1. Acesse [console.firebase.google.com](https://console.firebase.google.com/) e clique em **Adicionar projeto** (ex.: `arcadia-olimpo`). Pode desativar o Google Analytics.
2. No menu lateral, vá em **Authentication → Vamos começar → Sign-in method**:
   - Ative **Google** (escolha um e-mail de suporte e salve).
   - Ative **E-mail/senha** (salve).
3. No menu lateral, vá em **Firestore Database → Criar banco de dados**:
   - Escolha **Modo de produção**.
   - Região recomendada: **`southamerica-east1` (São Paulo)**.
4. Na aba **Regras** do Firestore, apague tudo, cole o conteúdo inteiro do arquivo **`firestore.rules`** deste repositório e clique em **Publicar**.
5. Na aba **Dados** do Firestore, clique em **Iniciar coleção**:
   - ID da coleção: **`board_members`**
   - ID do primeiro documento: **seu e-mail em letras minúsculas** (ex.: `seuemail@gmail.com`)
   - Campos do documento:
     - `email` *(string)*: `seuemail@gmail.com`
     - `name` *(string)*: `Seu Nome`
     - `role` *(string)*: `admin` *(apenas **Presidente** e **Vice-presidente** devem receber `admin`)*
     - `directorate` *(string)*: `Vice-presidente` *(ou `Presidente`)*

### Cargos oficiais da Chapa Olimpo (7)
- **Admin (`role: "admin"`):** `Presidente`, `Vice-presidente` (podem gerenciar a equipe autorizada)
- **Diretor (`role: "diretor"`):** `Tesoureiro`, `Secretário`, `Diretor de Esportes`, `Mídia`, `Diretor de Eventos` (criam e editam eventos em tempo real)
6. Vá em **Configurações do projeto (ícone ⚙️) → Seus aplicativos → Web (`</>`)**:
   - Dê o nome `Calendário Arcádia Olimpo` e registre o app.
   - Copie o objeto `firebaseConfig` e cole em **`firebase-config.js`** (substituindo `null`).

> **Dica:** você também pode testar antes colando o `firebaseConfig` direto no botão **Conectar Nuvem** dentro do app!

---

## Parte 2 — Publicar no GitHub Pages (`gestao-arcadia-olimpo`) sem instalar nada

1. Acesse [github.com/new](https://github.com/new).
2. Nome do repositório: **`gestao-arcadia-olimpo`**.
3. Marque **Public** (no plano gratuito do GitHub, o GitHub Pages exige repositório público; seus eventos **não** ficam no GitHub — ficam protegidos no Firestore só para os e-mails autorizados).
4. Clique em **Create repository**.
5. Na tela seguinte, clique em **uploading an existing file** e arraste todos os arquivos desta pasta:
   - `index.html`, `styles.css`, `app.js`, `cloud-sync.js`, `firebase-config.js`, `firestore.rules`, `.nojekyll`, `README.md`
   - Pasta `assets/` (com `logo-arcadia.jpg` e `logo-data.js`)
6. Clique em **Commit changes**.
7. Vá em **Settings → Pages**:
   - Em *Build and deployment*, selecione **Deploy from a branch**.
   - Escolha branch **`main`** e pasta **`/ (root)`** → clique em **Save**.
   - Em ~1 minuto seu link estará no ar em: `https://SEU-USUARIO.github.io/gestao-arcadia-olimpo/`
8. **PASSO ESSENCIAL para o Login Google funcionar:**
   - Volte no **Firebase Console → Authentication → Settings → Authorized domains → Add domain**.
   - Adicione: `SEU-USUARIO.github.io` *(sem `https://` e sem barra no final)*.

---

## Parte 3 — Adicionar os demais diretores da Chapa Olimpo

1. Abra o link do GitHub Pages e clique em **Entrar com Google** com a sua conta `admin`.
2. Clique no botão verde da Nuvem no topo do painel.
3. Clique em **Enviar eventos locais p/ Nuvem** se quiser subir as sugestões iniciais de 2027.
4. Na seção **Equipe Autorizada**, cadastre o e-mail, nome e cargo de cada membro da Chapa Olimpo — o app define automaticamente `admin` apenas para **Presidente** e **Vice-presidente**, e `diretor` para os demais cargos.
   - Para login via **E-mail/senha**, crie a senha inicial do diretor em **Firebase Console → Authentication → Users → Add user** (e peça para confirmar o e-mail clicando no link enviado).
   - Para login via **Google**, basta o e-mail estar cadastrado em **Equipe Autorizada**!

---

*A.A.A. Arcádia — UPE Campus Arcoverde • @aaa.arcadia • Arcádia Domina!*
