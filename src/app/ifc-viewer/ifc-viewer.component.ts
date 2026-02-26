import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild
} from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { IFCLoader } from 'three/examples/jsm/loaders/IFCLoader.js';

@Component({
  selector: 'app-ifc-viewer',
  templateUrl: './ifc-viewer.component.html',
  styleUrl: './ifc-viewer.component.css'
})
export class IfcViewerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('ifcCanvas', { static: true })
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

  status = 'No IFC loaded.';
  selectedExpressId: number | null = null;
  selectedIfcType = '-';
  selectedPropertiesJson = '';

  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(75, 1, 0.1, 2000);
  private readonly raycaster = new THREE.Raycaster();
  private readonly mouse = new THREE.Vector2();
  private readonly highlightMaterial = new THREE.MeshLambertMaterial({
    color: 0xff8a00,
    transparent: true,
    opacity: 0.55,
    depthTest: false
  });
  private renderer!: any;
  private controls!: OrbitControls;
  private ifcLoader!: IFCLoader;
  private loadedModel: any = null;
  private highlightedModelId: number | null = null;
  private animationHandle = 0;

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, canvas });
    this.renderer.setPixelRatio(window.devicePixelRatio);

    this.scene.background = new THREE.Color(0xe9edf2);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.7));

    const directional = new THREE.DirectionalLight(0xffffff, 0.9);
    directional.position.set(10, 20, 10);
    this.scene.add(directional);

    this.camera.position.set(8, 8, 12);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;

    this.ifcLoader = new IFCLoader();
    this.ifcLoader.ifcManager.setWasmPath('assets/web-ifc/');

    this.resizeRenderer();
    this.animate();
  }

  onIfcFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    if (this.loadedModel) {
      this.clearHighlight();
      this.scene.remove(this.loadedModel);
      this.loadedModel = null;
    }

    this.clearSelectionPanel();
    this.status = `Loading ${file.name}...`;

    const objectUrl = URL.createObjectURL(file);
    this.ifcLoader.load(
      objectUrl,
      (model: any) => {
        this.loadedModel = model;
        this.scene.add(model);
        this.status = `Loaded ${file.name}`;
        URL.revokeObjectURL(objectUrl);
      },
      undefined,
      (error: unknown) => {
        this.status = 'Failed to load IFC. Check console and wasm/api compatibility.';
        console.error('IFC load error', error);
        URL.revokeObjectURL(objectUrl);
      }
    );
  }

  onCanvasClick(event: MouseEvent): void {
    if (!this.loadedModel) {
      return;
    }

    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersections = this.raycaster.intersectObject(this.loadedModel, true);

    if (!intersections.length) {
      this.clearSelectionPanel();
      this.clearHighlight();
      return;
    }

    const intersection = intersections[0];
    const geometry = (intersection.object as any).geometry;
    const faceIndex = intersection.faceIndex;

    if (!geometry || faceIndex === null || faceIndex === undefined) {
      return;
    }

    const ifcManager = (this.ifcLoader as any).ifcManager;
    const modelID = this.loadedModel.modelID;
    const expressId = ifcManager.getExpressId(geometry, faceIndex);

    if (expressId === undefined || expressId === null) {
      return;
    }

    const itemProperties = ifcManager.getItemProperties(modelID, expressId, true);
    const propertySets = ifcManager.getPropertySets(modelID, expressId, true);
    const typeProperties = ifcManager.getTypeProperties(modelID, expressId, true);
    const materialProperties = ifcManager.getMaterialsProperties(modelID, expressId, true);

    this.selectedExpressId = expressId;
    this.selectedIfcType = ifcManager.getIfcType(modelID, expressId) ?? 'Unknown';
    this.selectedPropertiesJson = JSON.stringify(
      {
        itemProperties,
        propertySets,
        typeProperties,
        materialProperties
      },
      null,
      2
    );

    this.status = `Selected ExpressID ${expressId}`;
    this.highlightElement(modelID, expressId);
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.resizeRenderer();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationHandle);
    this.clearHighlight();
    this.highlightMaterial.dispose();
    this.controls.dispose();
    this.renderer.dispose();
  }

  private animate(): void {
    this.animationHandle = requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  private resizeRenderer(): void {
    if (!this.renderer) {
      return;
    }

    const canvas = this.canvasRef.nativeElement;
    const { clientWidth, clientHeight } = canvas;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
  }

  private clearSelectionPanel(): void {
    this.selectedExpressId = null;
    this.selectedIfcType = '-';
    this.selectedPropertiesJson = '';
  }

  private highlightElement(modelID: number, expressId: number): void {
    const ifcManager = (this.ifcLoader as any).ifcManager;
    if (this.highlightedModelId !== null) {
      ifcManager.removeSubset(this.highlightedModelId, this.scene, this.highlightMaterial);
    }

    ifcManager.createSubset({
      modelID,
      ids: [expressId],
      material: this.highlightMaterial,
      scene: this.scene,
      removePrevious: true
    });

    this.highlightedModelId = modelID;
  }

  private clearHighlight(): void {
    if (this.highlightedModelId === null || !this.ifcLoader) {
      return;
    }

    const ifcManager = (this.ifcLoader as any).ifcManager;
    ifcManager.removeSubset(this.highlightedModelId, this.scene, this.highlightMaterial);
    this.highlightedModelId = null;
  }
}
