# Angular IFC compatibility test app

This app is built to test the exact stack you asked for:

- `three@0.141.0`
- `IFCLoader` from that Three.js version
- `web-ifc-api.js` + `web-ifc.wasm` pair

## Run

```bash
cd angular-ifc-test
npm install
npm start
```

Then open the local URL from Angular CLI and load an `.ifc` file.

## How replacement testing works

Before build/start, the app copies the `three@0.141` matched pair into `src/assets/web-ifc/`:

- `web-ifc-api.js`
- `web-ifc.wasm`

`IFCLoader` is configured with:

```ts
ifcLoader.ifcManager.setWasmPath('assets/web-ifc/');
```

So if you want to test replacement behavior, manually swap files in `src/assets/web-ifc/` and restart.

Important compatibility note:

- `three@0.141` + latest `web-ifc` replacement can fail with:
  `WebAssembly.instantiate(): Import #0 "env": module is not an object or function`
- This indicates API/wasm/runtime incompatibility for this mixed-version setup.
- The default app config now uses the matched `r141` files to provide a stable baseline.

## Expected outcome

- If compatible: IFC model loads in the canvas.
- If incompatible: status shows failure and browser console reports `IFC load error`.
