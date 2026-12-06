import { chromium } from "playwright";
import { access, mkdir, readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const directory = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(directory, "ebook.html");
const outputDirectory = directory;
const pageCount = 30;

await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });

try {
  const context = await browser.newContext({
    viewport: { width: 1700, height: 2700 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);

  const sourceChecks = await page.evaluate(() => {
    const articles = [...document.querySelectorAll("article.pagina")];
    const brokenLinks = [...document.querySelectorAll(".indice a")].filter(
      (link) => !document.querySelector(link.hash),
    );

    return {
      articles: articles.length,
      brokenLinks: brokenLinks.map((link) => link.getAttribute("href")),
      fontStatus: document.fonts.status,
      coverImageLoaded: document.querySelector(".capa-imagem")?.naturalWidth > 0,
    };
  });

  if (sourceChecks.articles !== pageCount) {
    throw new Error(
      `Expected ${pageCount} designed pages, found ${sourceChecks.articles}.`,
    );
  }
  if (sourceChecks.brokenLinks.length) {
    throw new Error(`Broken contents links: ${sourceChecks.brokenLinks.join(", ")}.`);
  }
  if (sourceChecks.fontStatus !== "loaded") {
    throw new Error(`Local fonts did not finish loading: ${sourceChecks.fontStatus}.`);
  }
  if (!sourceChecks.coverImageLoaded) {
    throw new Error("The cover image could not be loaded.");
  }

  const setCoverSize = async (width, height) => {
    await page.locator(".capa").evaluate(
      (cover, size) => {
        cover.style.cssText +=
          `;width:${size.width}px;height:${size.height}px;min-height:${size.height}px;` +
          `max-height:${size.height}px;padding:0;overflow:hidden`;
        const image = cover.querySelector(".capa-imagem");
        image.style.cssText +=
          `;display:block;width:${size.width}px;height:${size.height}px;object-fit:cover`;
      },
      { width, height },
    );
  };

  await page.locator(".barra").evaluate((toolbar) => {
    toolbar.style.display = "none";
  });
  await page.locator(".livro").evaluate((book) => {
    book.style.cssText += ";display:block;width:1600px;margin:0;padding:0";
  });
  await page.locator(".pagina.capa").evaluate((cover) => {
    cover.style.position = "relative";
  });
  await setCoverSize(1600, 2560);
  const coverImage = page.locator(".capa-imagem");
  await coverImage.screenshot({
    path: path.join(outputDirectory, "capa-1600x2560.png"),
    animations: "disabled",
    scale: "css",
  });
  await coverImage.screenshot({
    path: path.join(outputDirectory, "capa-3200x5120.png"),
    animations: "disabled",
    scale: "device",
  });

  await setCoverSize(400, 640);
  await coverImage.screenshot({
    path: path.join(outputDirectory, "capa-miniatura.jpg"),
    animations: "disabled",
    quality: 92,
    scale: "css",
    type: "jpeg",
  });

  for (const [file, width, height] of [
    ["capa-1600x2560.png", 1600, 2560],
    ["capa-3200x5120.png", 3200, 5120],
    ["capa-miniatura.jpg", 400, 640],
  ]) {
    const image = await readFile(path.join(outputDirectory, file));
    if (file.endsWith(".png")) {
      const actualWidth = image.readUInt32BE(16);
      const actualHeight = image.readUInt32BE(20);
      if (actualWidth !== width || actualHeight !== height) {
        throw new Error(
          `${file} is ${actualWidth}x${actualHeight}; expected ${width}x${height}.`,
        );
      }
    }
  }

  await page.emulateMedia({ media: "print" });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);

  const overflowingPages = await page.locator(".pagina:not(.capa)").evaluateAll((pages) =>
    pages.flatMap((element) => {
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const bottomLimit = bounds.bottom - parseFloat(style.paddingBottom);
      const footer = element.querySelector(".pagina-rodape");
      const footerBounds = footer?.getBoundingClientRect();
      const footerOverflow = footerBounds && footerBounds.bottom > bottomLimit + 1;
      const contentOverlapsFooter = [...element.children].some((child) => {
        if (child === footer) return false;
        return child.getBoundingClientRect().bottom > (footerBounds?.top ?? bottomLimit) + 1;
      });

      return footerOverflow || contentOverlapsFooter || element.scrollHeight > element.clientHeight + 1
        ? [element.id]
        : [];
    }),
  );

  if (overflowingPages.length) {
    throw new Error(
      `Page content overlaps the footer on: ${overflowingPages.join(", ")}.`,
    );
  }

  await page.pdf({
    path: path.join(outputDirectory, "ebook.pdf"),
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: false,
  });

  await access(path.join(outputDirectory, "ebook.pdf"));
  console.log(
    `Built ${pageCount}-page ebook.pdf and three cover images with embedded local fonts.`,
  );
} finally {
  await browser.close();
}
