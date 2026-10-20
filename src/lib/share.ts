import { MEDIA_TYPES, linkLabel, type Item } from "./media";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function reviewHtml(i: Item) {
  const type = MEDIA_TYPES.find((m) => m.id === i.type)!.label.replace(/s$/, "");
  const stars = i.rating ? "★".repeat(i.rating) + "☆".repeat(5 - i.rating) : "";
  const meta = [type, i.creator, i.year].filter(Boolean).map((x) => esc(x!)).join(" · ");
  const paras = i.thoughts.split(/\n{2,}/).filter((p) => p.trim())
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const links = i.links.map((l) => `<a href="${esc(l)}">${esc(linkLabel(l))}</a>`).join(" · ");
  return [
    `<h2>${esc(i.title)}</h2>`,
    `<p><em>${meta}</em></p>`,
    i.image ? `<p><img src="${esc(i.image)}" alt="${esc(i.title)}" style="max-width:300px"></p>` : "",
    stars ? `<p><strong>${stars}</strong> (${i.rating}/5)</p>` : "",
    paras,
    links ? `<p>${links}</p>` : "",
  ].join("");
}

export function reviewText(i: Item) {
  return [
    i.title,
    [i.creator, i.year].filter(Boolean).join(" · "),
    i.rating ? "★".repeat(i.rating) + "☆".repeat(5 - i.rating) : "",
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
