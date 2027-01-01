# ORVELKA

ORVELKA is a 2-on-2 3D mech action game that runs in the browser alone. You pick one of eight mechs and fight with a partner against two opponents, against the CPU or online.

[Play in the browser](https://masseater.github.io/orvelka/)

## Usage

You need [Node.js](https://nodejs.org) 26.15.1 and [Vite+](https://viteplus.dev), which runs every task of this repository. The game draws with [three.js](https://threejs.org) on WebGPU, and falls back to WebGL 2.

```sh
vp install
cd apps/orvelka
vp dev
```

Vite prints the address of the game. The same server also has a mech viewer at `/viewer.html`, tuning screens at `/tuner.html` and the mech showcase at `/showcase.html`. `vp build` writes the game to `dist/`.

## Checking a change

At the root of the repository, `vp run verify` runs the static checks and `vp run ci` runs the tests.

## License

[AGPL-3.0](LICENSE)
