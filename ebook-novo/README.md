# ASTROS E VOCÊ — e-book

`ebook.html` é o arquivo-fonte. Ele usa `ebook.css` e as fontes Lora e Instrument Sans guardadas em `fonts/`, sem depender de fontes remotas.

## Gerar os arquivos

Instale as dependências e o Chromium uma vez:

```sh
npm install
npx playwright install chromium
```

Gere o PDF e as três imagens de capa com:

```sh
npm run build
```

O comando gera `ebook.pdf`, `capa-1600x2560.png`, `capa-3200x5120.png` e `capa-miniatura.jpg` nesta pasta. O PDF usa a capa original em `Gemini_Generated_Image_u4d7ofu4d7ofu4d7.jfif`, páginas internas A5 e fontes incorporadas.

## Entrega no site

No `index.html` da raiz, configure `CONFIG.BACKEND_URL` com a URL do backend Pix. A criação do pagamento deve responder com `{ "id": "...", "copiaECola": "..." }`; a consulta `GET /pix/{id}` deve informar `{ "pago": true }` somente após confirmação. Então o site exibe o mapa e o link de download do PDF. `DEMO_MODE` fica desativado por padrão; use-o apenas em desenvolvimento.

O site estático não protege arquivos publicados: enquanto `ebook.pdf` estiver no repositório público, qualquer pessoa com o endereço direto poderá baixá-lo. Para vender com entrega protegida, hospede o PDF em armazenamento privado e faça o backend entregar um link temporário após validar o pagamento.
