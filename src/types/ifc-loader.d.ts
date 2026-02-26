declare module 'three/examples/jsm/loaders/IFCLoader.js' {
  import { Loader, Object3D } from 'three';

  export class IFCLoader extends Loader {
    ifcManager: {
      setWasmPath(path: string): void;
    };

    load(
      url: string,
      onLoad: (object: Object3D) => void,
      onProgress?: (event: ProgressEvent<EventTarget>) => void,
      onError?: (event: unknown) => void
    ): void;
  }
}
