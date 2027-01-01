const files = import.meta.glob<string>("/public/**/*.{bin,json,mp3,webp}", {
  eager: true,
  import: "default",
  query: "?url",
});

export function fileOf(path: string): string {
  const url = files[`/public/${path}`];
  if (!url) throw new Error(`${path} が無い`);
  return url;
}
