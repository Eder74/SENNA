# S.E.N.N.A. · versão GitHub

Login com e-mail e senha, liberação pelo moderador e os dados protegidos no Firebase.
O site (HTML) fica no GitHub Pages; **os dados nunca ficam no GitHub**.

| Peça | Onde fica |
|---|---|
| Páginas (Central, Ajustes, Usuários, Importar) | GitHub Pages |
| Login e senhas | Firebase Authentication (a senha é guardada pelo Google; a S.E.N.N.A. não grava senha) |
| Dados dos módulos, cargas, metas, usuários | Firestore, protegido por `firestore.rules` |
| Arquivos de migração `*.senna.json` | Só no seu computador (estão no `.gitignore`) |

## 1. Firebase (uma vez, pelo navegador)

1. Acesse console.firebase.google.com e crie o projeto `senna-ldm` (pode desligar o Google Analytics).
2. **Authentication › Método de login › E-mail/senha › Ativar.**
3. **Firestore Database › Criar banco** › modo produção › local `southamerica-east1 (São Paulo)`.
4. **Firestore › Regras**: apague o conteúdo, cole o arquivo `firestore.rules` e clique em Publicar.
5. **Configurações do projeto › Seus apps › Web (</>)**: registre o app e copie o bloco `firebaseConfig` para `assets/firebase-config.js`.
6. Depois de publicar no GitHub (passo 2): **Authentication › Configurações › Domínios autorizados › Adicionar** `SEU-USUARIO.github.io`.

## 2. GitHub (comandos no terminal, dentro desta pasta)

```bash
# instalar (uma vez)
winget install Git.Git
winget install GitHub.cli

# login no GitHub (abre o navegador; não salve token em arquivo)
gh auth login

# criar o repositório e enviar
git init -b main
git add .
git commit -m "S.E.N.N.A. - Central e Ajustes com login"
gh repo create senna --private --source . --push

# ligar o GitHub Pages na branch main
gh api -X POST repos/{owner}/senna/pages -f "source[branch]=main" -f "source[path]=/"
```

O endereço fica `https://SEU-USUARIO.github.io/senna/`.
GitHub Pages a partir de repositório **privado** exige plano pago (Pro/Team/Enterprise). No plano gratuito o repositório precisa ser público: o código fica visível, mas os dados continuam protegidos pelo login.

Para publicar uma alteração depois:

```bash
git add .
git commit -m "descreva a alteração"
git push
```

## 3. Primeiro moderador

1. Abra o site, clique em **Solicitar acesso** e crie seu acesso.
2. No Firebase: **Firestore › usuarios ›** o documento com o seu e-mail › mude `status` para `aprovado` e `papel` para `moderador`.
3. Recarregue o site. Daqui para frente, os acessos são liberados na página **Usuários** (link no canto inferior direito).

Papéis: **Lojas** (perfil padrão de todo pedido de acesso: só abre a Solicitação de Ajustes e a Abertura de Litígio e envia os próprios pedidos e chamados), **leitor** (só vê), **auditor** (faz checklists), **piloto** (sobe cargas e edita metas), **moderador** (tudo + libera acessos).

## 4. Importar os dados atuais

Com o moderador ativo, abra **Importar dados** e selecione `ajustes.senna.json` e `central.senna.json`
(entregues separadamente pelo Senna, fora do repositório). Eles trazem a base de lançamentos, o cadastro de produtos,
as cargas, a meta, o resumo do Pit Stop e o status da Central.

## Módulos

| Pasta | Módulo |
|---|---|
| `central/` | S.E.N.N.A. - Central |
| `ajustes/` | Ajustes |
| `rotativo/` | Inventários Rotativos |
| `io/` | Inventário Oficial |
| `nal/` | NAL |
| `nfs/` | NFs Pendentes |
| `checklists/` | Checklists (quem preenche checklist precisa do papel **Auditor** ou **Piloto**) |
| `pitstop/` | Pit Stop (lê ao vivo o resumo que cada módulo grava) |
| `cadastro/` | Cadastro de Itens (ao gravar uma versão, NAL, Rotativo, Ajustes, I.O. e Solicitação passam a usá-la) |
| `solicitacao/` | Solicitação de Ajustes (lojas enviam; a Prevenção analisa com aviso de NF pendente e de estoque em restrição) |
| `pitwall/` | Pit Wall: resumo do Controle Físico do CD, matriz de risco, volumes e perdas, apresentação e carga única das 7 atividades |
| `cdnc/` `cdemb/` `cdrec/` `cdcofre/` `cdpack/` `cdpaf/` `cdtransf/` | Box de Controle: Apontamento de NC, Embalagem, Recebimento, Cofre, 3ª Via Packlist, PAF e Transferência |
| `estoque/` | Estoque (posição diária SIGEQ150 por tipo de depósito, alertas e de-para das últimas 30 posições) |

## App no celular e no tablet

No celular ou tablet, os módulos ganham uma barra inferior (Início, Módulos e Conta) e botões maiores.
Para instalar como app:
- **Android (Chrome):** menu ⋮ › **Instalar app**, ou Conta › **Instalar o app neste aparelho**.
- **iPhone/iPad (Safari):** botão Compartilhar › **Adicionar à Tela de Início**.

O app guarda só as páginas, nunca os dados: sem internet ele abre, mas os números precisam de conexão.

## Limites desta versão

- **Beto e Bety foram retirados.**
- **Fotos e assinaturas do Checklists** ficam no próprio Firestore, reduzidas para caber (até ~650 KB cada).
- **Importar dados substitui o módulo inteiro.** Se o módulo já recebeu cargas direto no site, não importe o arquivo dele de novo.

## Atualização de 15/12/2026

O que mudou: todos os módulos na versão atual do claude.ai, dois módulos novos (Solicitação de Ajustes e Estoque),
o papel **Lojas**, o botão animado de voltar à Central e o filtro Status (Em atraso / Entrada OK) nas NFs.

1. Substitua os arquivos desta pasta no repositório e publique (`git add .`, `git commit`, `git push`).
2. **Firebase › Firestore › Regras**: cole o `firestore.rules` novo e clique em Publicar. Sem isso, a Solicitação de Ajustes não grava os pedidos das lojas.
3. Como moderador, abra **Importar dados** e importe, nesta ordem, os arquivos entregues pelo Senna fora do repositório:
   - `bases-embutidas.senna.json` — só as bases (não apaga dados de nenhum módulo);
   - `estoque.senna.json` e `solicitacao.senna.json` — módulos novos, ainda sem dados no site;
   - `cadastro-produtos-v2.senna.json` — **só se** o Cadastro de Itens do site ainda não tiver versão própria; se já tiver, não importe (ele substituiria pela v2).
4. Para quem só faz solicitações, aprove o acesso com o papel **Lojas**.

Os arquivos `*.senna.json` têm dados da LDM: nunca suba no GitHub (estão no `.gitignore`).

## Atualização de 21/12/2026 · camada de segurança do perfil Lojas

O que mudou: o usuário **Lojas** com filial vinculada passa a consultar Ajustes, Inventário Rotativo, NAL, Pit Stop, NFs Pendentes,
Inventário Oficial e Estoque, vendo **só os dados da própria filial**. O recorte acontece no Firebase, e não só na tela:
cada carga gravada por Piloto/Moderador gera também uma cópia recortada por filial em `lojas/F<filial>/`, e a regra do
Firestore só deixa a loja ler a pasta dela (`assets/senna-fatias.js`).

Também foram fechadas duas brechas que já existiam: a loja conseguia ler as bases completas dos módulos (`embutidos/`) e a
lista de usuários com e-mail. Agora a loja lê só o Cadastro de Itens (usado na Solicitação e no Litígio) e o próprio cadastro.

Passos:
1. Substitua no repositório: `assets/senna-runtime.js`, `assets/senna-fatias.js` (novo), `moderacao/index.html`,
   `importar/index.html`, `nal/index.html` e `firestore.rules`. Publique (`git add .`, `git commit`, `git push`).
2. **Firebase › Firestore › Regras**: cole o `firestore.rules` novo e clique em Publicar.
3. Como moderador, abra **Usuários** e clique em **Publicar dados das lojas** (a primeira vez grava a cópia de todas as
   filiais e pode levar alguns minutos; não feche a página).
4. Na mesma tela, preencha a **Filial** de cada usuário com papel **Lojas**. Sem filial, ele continua só com os pedidos.
5. Abra o NAL uma vez como Piloto/Moderador: ele grava a cópia dos litígios abertos no S.E.N.N.A., que também vai para as lojas.

Depois disso, toda carga nova publica a cópia das lojas sozinha (aviso no canto inferior esquerdo; não feche a página
enquanto ele estiver aberto). Estoque e Pit Stop ficam inteiros para a loja: consulta de itens da LDM inteira e pódio da rede.

## Atualização de 22/12/2026 · Box de Controle (Controle Físico do CD)

O que mudou: oito módulos novos (sete atividades e o Pit Wall) no **Box de Controle** da Central e a regra de procedência do litígio
(no prazo, destino com checklist e origem sem checklist = procedente para quem abriu).

1. Substitua os arquivos da pasta no repositório e publique (`git add .`, `git commit`, `git push`).
2. **`firestore.rules` não mudou naquela atualização** (mudou em 23/12, com o Acessos): os módulos novos já ficam fechados para Lojas, NAL, Fiscal e Monitoramento pela regra geral.
3. Como Piloto ou Moderador, abra **Pit Wall › Importar dados** e suba o consolidado do Controle Físico (.xlsx) uma vez,
   em **Substituir a base completa**. Cada aba vai para o módulo dela. Depois, use **Adicionar dados** no Pit Wall ou no módulo.

Como funciona:
- As contas ficam em `assets/senna-cd.js`, usado pelos módulos e pelo Pit Wall: o mesmo número aparece nos dois lugares.
- Registro com o mesmo Código não duplica. Unidade que não começa com "CD" é guardada, mas fica fora dos indicadores.
- Documento de motorista (CPF, RG, CNH) não é gravado.
- Sem meta gravada, a luz compara com a média dos 3 meses anteriores ao período. A meta é definida em **Importar dados**.
- O Pit Wall é um painel único (controles, telemetria, matriz de risco, volumes e equipe), sem velocímetros nem luzes de partida; esses continuam nos 7 módulos.
- Pistas da Central = quantidade de módulos (calculada sozinha). Corredores = unidades.
- Cursor de chave: `assets/senna-cursor.js`. Desligar num aparelho: abrir qualquer página com `?cursor=normal`.
- Controle de Estoque CD: endereço novo `https://estoque-cajamar.github.io/`, na Oficina (abre em nova aba) e na leitura do NET do CD em Resultados.

## Atualização de 23/12/2026 · Acessos
- `acessos/` + `assets/senna-acessos.js`: uso de cada módulo, só para o Moderador. A contagem fica em `assets/senna-runtime.js` (contarAcesso).
- **Exige publicar o `firestore.rules` novo** (Firebase › Firestore Database › Regras). Sem isso nada é contado.
- Grava pessoa, perfil, filial, módulo, dia e hora. Não grava o conteúdo consultado. Conta a partir da publicação.

## Atualização de 28/12/2026 · Agenda, Solicitação de Ajustes, Rotativo
- `firestore.rules` **não mudou** nesta atualização.
- **Rotativo, NAL e NFs Pendentes:** a tela espera todas as cargas (antes desistia em 10 s e ficava com a base inicial). No Rotativo o mês acompanha a carga nova e há a opção **Ano (todos os meses)**. Resumo do Pit Stop só é gravado com todas as cargas lidas.
- **Solicitação de Ajustes:** cruzamento automático em `assets/senna-cruzamento.js`, lendo NFs Pendentes e Estoque. Os uploads de NFs e estoque saíram da aba Dados.
- **Agenda:** campo **Pessoa da agenda** em Usuários (`usuarios/<uid>.pessoaAgenda`) e aviso ao entrar em `assets/senna-agenda-aviso.js`. Pendente = dia útil sem programação nem folga nos últimos 30 dias, até hoje; feriado nacional não conta.
- **Natal:** o gorro sai em 26/12 (`acessorioAte` em `assets/senna-eventos.js`); a árvore da Oficina fica até 06/01.
- **Reunião de Indicadores:** ao abrir, atualiza sozinha os módulos cujo resumo está atrás da última carga (abre o módulo escondido e espera o resumo novo). O resumo só é gravado com todas as cargas lidas (`v:2`).
- **Agenda:** abre em **Hoje + 7 dias**, inclusive na virada do ano; no mês, a escala já abre rolada no dia de hoje.
- **NFs Pendentes:** aba **NFs pendentes** (uma linha por NF, pela loja de destino), a partir da carga de NFs pendentes.
- **Pit Stop:** Perdas = 100 até 0,25% da venda paga, 99 a 80 até 0,50% (meta), 79 a 20 até 1,00% e 0 acima (`FAIXAS_PERDA`); NFs = 100 até a meta, caindo até 0 em 10%; NET sem GCTO e GSAC, que aparecem à parte.
- **Operação CD:** perfil `cd`, só leitura de NFs Pendentes, NAL e Estoque (exige `firestore.rules` de 28/12). **NFs pendentes:** operação pela Lógica Estoque, filtros com várias opções e consolidado por loja.
- **Manual da Loja (`manual/`):** página única, aberta sem login, com telas de exemplo (dados fictícios). Links na Central, na tela de entrada e em Conta (celular).
- **Lojas:** Solicitação de Ajustes ganhou **Minhas solicitações** (situação copiada por Piloto/Moderador para `dev` no pedido); abas internas ocultas (`ABAS_OCULTAS_LOJA` no runtime); meta de perda fixa em 0,50% da venda paga em Resultados e no Pit Stop.
- **Usuários (29/12):** `Enviar link de senha` (e-mail do Firebase para a própria pessoa) e `Remover` (status `removido`, com opção de restaurar). O login em si só é apagado no console do Firebase › Authentication.
- **Acessos › Luzes das filiais (29/12):** usuários habilitados por filial. 0 = vermelha, 1 ou 2 = amarela, 3 = verde, mais de 3 = atenção (`ALVO_FIL`).

## Atualização de 30/12/2026 · Devolução Multifilial, Litígio, Ajustes e Estoque
- **Exige publicar o `firestore.rules` novo** (Firebase › Firestore Database › Regras), antes de subir os arquivos. Só o módulo novo depende dele.
- **`multifilial/` (novo, Box de Solicitações):** quem recebeu abre (`dev`), Piloto/Moderador informa o pedido e o depósito (`ped`), quem faturou a venda informa a NF de transferência (`nf`). A loja lê o que abriu e o que a filial dela faturou. Motivos e estados: listas `MOTIVOS` e `ESTADOS` no começo do script. Anexos (NFD) abrem só pelo código do arquivo.
- **Operação CD** passa a abrir e acompanhar Devolução Multifilial.
- **Litígio:** Procedente exige o depósito do pedido (WN, WA ou LT) por tipo de problema (`ana.dep`); o Fiscal informa pedido, NF e série (`ped.peds`, `ped.nfp`), que aparecem em Meus chamados, no Excel e no NAL. Pedido antigo sem NF continua concluído, com o aviso "falta a NF" para o Fiscal.
- **Solicitação de Ajustes:** campo `urgente` no pedido e fila separada em Urgentes e Rotina; GCTO marcado em Aprovados para lançar (só em ganho); ícones de copiar e número da filial; histórico filtrado pelo horário do lançamento (`lancadoEm`), sem o corte do Período.
- **Estoque:** Visão CD, Lojas ou LDM (CD + Lojas), com o total de cada um em Consultar itens.

## Atualização de 30/12/2026 (tarde) · Perfis Fiscal e Operação CD, histórico por filial e ERRO! Devolução Multifilial
- **Ordem:** 1) publicar o `firestore.rules`; 2) subir os arquivos; 3) Usuários › **Publicar dados das lojas** (cria a cópia do CD, `lojas/F2`, para NAL e NFs).
- **Operação CD:** só dados da filial 2. NAL e NFs vêm da fatia `lojas/F2`; o Estoque lê só as posições da filial 2. Abre litígio, imagens e Multifilial.
- **Fiscal:** mesma visão das Lojas, pela filial do cadastro, mais as abas Fiscais (rede inteira) do Litígio e da Multifilial. Sem filial, só o Box de Solicitações.
- **ERRO! Devolução Multifilial:** Nova devolução → Fiscal emite o pedido → loja de origem informa a NF. Abas Fiscal e Consolidado: Fiscal, Auditor e Moderador.
- **Histórico por filial** (`SENNA.equipe()`): Ajustes, Litígio, B.O. e Multifilial. Imagens continua pessoal, assim como os dados pessoais do B.O.

## Atualização de 30/12/2026 (fim da tarde) · Fiscal no Box de Resultados e exportação do Estoque
- **Ordem:** 1) publicar o `firestore.rules`; 2) subir os arquivos.
- **Fiscal sem filial:** Box de Solicitações + Box de Resultados com a rede inteira, só leitura, sem Atualizar dados. Com filial, igual a Lojas.
- **Estoque › Consultar itens › Exportar estoque:** segue os filtros da tela. Aba Estoque com 8 colunas e aba Resumo com a data da posição de cada filial (o WN é sempre da posição mais recente). Lojas exporta só a própria filial. Se uma filial não abrir, o arquivo não é gerado.

## Atualização de 30/12/2026 (noite) · Confirmação de entrada da NF no Litígio e na ERRO! Devolução Multifilial
- **Ordem:** 1) publicar o `firestore.rules`; 2) subir os arquivos (inclui o novo `assets/senna-entrada.js`).
- **Quem confirma ou desfaz:** filial destino da NF, NAL e Moderador. Desfazer exige motivo.
- **Registro:** cada ação é um documento novo em `modulos/<litigio|multifilial>/ent`, com pessoa, perfil, filial e hora do servidor. A regra só permite criar: ninguém altera nem apaga.
- **Litígio:** o Fiscal informa o Destino da NF em cada pedido (vem sugerido: falta = quem recebeu; sobra e avaria = quem enviou). Pedido gravado antes desta versão só tem confirmação do NAL ou do Moderador, até o Fiscal gravar de novo.
- **Multifilial:** o destino é quem recebeu a devolução. O NAL passou a acessar a Central e, na Multifilial, só a aba Entradas.
- **Situação:** só fica Concluído depois da entrada confirmada. Litígio antigo sem NF informada continua concluído. Se a NF for corrigida, a entrada precisa ser confirmada de novo.
