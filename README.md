# Veridt

Site do Veridt. A interface web fica em `web/` (Vite, React, TypeScript, Tailwind e shadcn/ui). O plano de trabalho está em `AGENTS.md`. O método está no livro em `docs/`.

## Desenvolvimento local

Com Docker instalado, use um único comando para subir o backend (Compose em segundo plano) e o front (Vite no terminal):

```bash
npm install
make dev
```

Equivalente com npm:

```bash
npm run dev
```

O Vite fica em `http://localhost:5173` e encaminha `/v1` para o gateway em `http://localhost:8080`, onde o nginx também serve o site já compilado. Os e-mails locais aparecem no Mailpit em `http://localhost:8025`, o console do MinIO (armazenamento imutável) em `http://localhost:9001` e a chave pública Ed25519 dos manifestos em `GET http://localhost:8080/v1/keys/manifest`. O comportamento da API está em `docs/src/fluxos.md`.

### Roteiro rápido de demonstração

1. Crie uma conta em `http://localhost:5173/register`, confirme o e-mail no Mailpit (`http://localhost:8025`) e faça login.
2. Em **Créditos**, compre um pacote para creditar o saldo.
3. Em **Novo registro**, teste uma **Captura de tela** (ex.: `https://example.com/`) acompanhando a fila até a conclusão com manifesto assinado, ou um **Vídeo de navegação** navegando ao vivo e clicando em **Concluir gravação**.
4. Consulte o hash do manifesto assinado em **Registros** (detalhes do registro) e no e-mail de conclusão recebido no Mailpit; os artefatos e `manifest.json` ficam gravados no bucket `veridt-evidence` do MinIO (`http://localhost:9001`).

Ao encerrar o Vite (Ctrl+C), os containers continuam rodando. Para parar a stack:

```bash
make down
```

### Comandos separados

Se preferir dois terminais ou só uma parte da stack:

| Comando | O que faz |
| :--- | :--- |
| `make up` | Sobe só o backend (Compose em primeiro plano, com logs no terminal) |
| `make web-dev` ou `npm run dev:web` | Sobe só o Vite (exige o backend já no ar) |
| `make logs` | Acompanha os logs do Compose |
| `make down` | Para e remove os containers da stack |
| `make upgrade-db` | Aplica, em um banco que já existia, os papéis que protegem a trilha de auditoria |

Para rodar apenas a interface, sem backend:

```bash
npm run dev:web
```

O enunciado e a arquitetura de referência ficam em [ESA_Trabalho](https://github.com/RottyWheels/ESA_Trabalho.git). Este repositório não copia aqueles arquivos.

## Livro (`docs/`)

```bash
make docs-serve
```

O servidor abre em `http://localhost:3000`.

675.662.650-75
BA 000000