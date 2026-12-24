const LIST: [string, string][] = [
  ["Dela", "DelaGothicOne-Regular"],
  ["ZenB", "ZenKakuGothicNew-Bold"],
  ["ZenK", "ZenKakuGothicNew-Black"],
  ["ZenM", "ZenKakuGothicNew-Medium"],
  ["Dot", "DotGothic16-Regular"],
  ["Yusei", "YuseiMagic-Regular"],
  ["Mincho", "ShipporiMincho-Bold"],
  ["Rock", "RocknRollOne-Regular"],
  ["Yomogi", "Yomogi-Regular"],
];
export const fonts = async (): Promise<void> => {
  await Promise.all(LIST.map(async ([name, file]) => {
    const f = new FontFace(name, `url(/fonts/${file}.ttf)`);
    await f.load();
    document.fonts.add(f);
  }));
};
