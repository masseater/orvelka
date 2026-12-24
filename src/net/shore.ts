const ANSWER = 1500;

let behind = 0;

export const shoreTime = (): number => Date.now() + behind;

export const askShore = (): Promise<boolean> => fetch(location.href, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(ANSWER) }).then(({ headers }) => {
  const told = Date.parse(headers.get("date") ?? "");
  if (told) behind = told - Date.now();
  return true;
}, () => false);
