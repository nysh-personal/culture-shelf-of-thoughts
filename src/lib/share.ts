import { MEDIA_TYPES, linkLabel, type Item } from "./media";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const stars = (rating: number) => (rating ? "★".repeat(rating) + "☆".repeat(5 - rating) : "");

export function reviewHtml(i: Item) {
  const type = MEDIA_TYPES.find((m) => m.id === i.type)!.label.replace(/s$/, "");
  const meta = [type, i.creator, i.year].filter(Boolean).map((x) => esc(x!)).join(" · ");
  const paras = i.thoughts.split(/\n{2,}/).filter((p) => p.trim())
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const links = i.links.map((l) => `<a href="${esc(l)}">${esc(linkLabel(l))}</a>`).join(" · ");
  const st = stars(i.rating);
  return [
    `<h2>${esc(i.title)}</h2>`,
    `<p><em>${meta}</em></p>`,
    i.image ? `<p><img src="${esc(i.image)}" alt="${esc(i.title)}" style="max-width:300px"></p>` : "",
    st ? `<p><strong>${st}</strong> (${i.rating}/5)</p>` : "",
    paras,
    links ? `<p>${links}</p>` : "",
  ].join("");
}

export function reviewText(i: Item) {
  return [
    i.title,
    [i.creator, i.year].filter(Boolean).join(" · "),
    stars(i.rating),
    i.thoughts,
    i.links.join("\n"),
  ].filter(Boolean).join("\n\n");
}

export async function copyReview(i: Item) {
  const html = reviewHtml(i), text = reviewText(i);
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([text], { type: "text/plain" }),
      }),
    ]);
  } else {
    await navigator.clipboard.writeText(text);
  }
}

export function roundupHtml(items: Item[], title: string, intro: string) {
  return [
    `<h1>${esc(title)}</h1>`,
    intro.trim() ? `<p>${esc(intro).replace(/\n/g, "<br>")}</p>` : "",
    ...items.map(reviewHtml),
  ].join("");
}

export function roundupText(items: Item[], title: string, intro: string) {
  return [title, intro.trim() ? intro : "", ...items.map(reviewText)]
    .filter(Boolean)
    .join("\n\n———\n\n");
}

export async function copyRoundup(items: Item[], title: string, intro: string) {
  const html = roundupHtml(items, title, intro);
  const text = roundupText(items, title, intro);
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([text], { type: "text/plain" }),
      }),
    ]);
  } else {
    await navigator.clipboard.writeText(text);
  }
}
