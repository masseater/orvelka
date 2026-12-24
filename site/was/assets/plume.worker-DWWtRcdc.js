const COLS = 8;
const PLANES = 8;
const TEXEL = 4;
async function unroll(books) {
	const page = 20736 * TEXEL;
	const out = [0, 1].map(() => new Uint8Array(page * 64 * books.length));
	await Promise.all(books.map(async (blob, book) => {
		const image = await createImageBitmap(blob, {
			colorSpaceConversion: "none",
			premultiplyAlpha: "none"
		});
		const [w, h] = [image.width, image.height / PLANES];
		const c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
		for (let plane = 0; plane < PLANES; plane++) {
			c.drawImage(image, 0, plane * h, w, h, 0, 0, w, h);
			const from = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer);
			const to = out[plane >> 2];
			for (let k = 0; k < 64; k++) {
				const [ox, oy] = [k % COLS * 144, Math.floor(k / COLS) * 144];
				let at = (book * 64 + k) * page + (plane & 3);
				for (let y = 0; y < 144; y++) for (let x = 0, o = (oy + y) * w + ox; x < 144; x++, o++, at += TEXEL) to[at] = from[o];
			}
		}
		image.close();
	}));
	return out;
}
// src/view/plume.worker.ts
self.onmessage = ({ data }) => void unroll(data).then((sent) => self.postMessage(sent, { transfer: sent.map((a) => a.buffer) })).catch(reportError);

//# sourceMappingURL=plume.worker-DWWtRcdc.js.map