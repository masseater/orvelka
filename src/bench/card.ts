import "#/style.css";
import { loadTypeface } from "#/lettering/index.ts";
import { cardHtml } from "#/screens/index.ts";

export async function card(q: URLSearchParams): Promise<void> {
  document.body.innerHTML = cardHtml(q.getAll("line"));
  await loadTypeface();
  await Promise.all([...document.images].map((image) => image.decode()));
  for (const move of document.getAnimations()) move.finish();
}
