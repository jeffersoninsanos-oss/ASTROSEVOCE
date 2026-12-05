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

O comando gera `ebook.pdf`, `capa-1600x2560.png`, `capa-3200x5120.png` e `capa-miniatura.jpg` nesta pasta. O PDF usa capa vetorial, páginas internas A5 e fontes incorporadas.
