# Acessórios de evento do S.E.N.N.A.

O capacete da Central e o piloto dos carrinhos (botão Voltar à Central e tela de largada) recebem um acessório conforme o calendário.
A regra fica em `assets/senna-eventos.js`.

| Evento | Janela | Acessório | Arquivos |
|---|---|---|---|
| Natal | 01/12 a 06/01 | Gorro de Natal; árvore no canto da Oficina (`natal-arvore.webp`) | `natal-gorro.svg`, `natal-gorro-mini.svg`, `natal-capacete.svg` |

Testar um evento fora da data: abra qualquer página com `?evento=natal`. Desligar: `?evento=nenhum`.
A escolha fica guardada naquele aparelho até ser trocada.

Novo evento: acrescente uma linha em `LISTA` e desenhe o acessório em `ACESSORIOS`
(versão `grande` para o capacete, viewBox 640x560, e `mini` para o piloto, capacete com centro 66,19 e raio 7).
