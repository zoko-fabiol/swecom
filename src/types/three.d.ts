declare module 'three' {
  export class WebGLRenderer {
    domElement: HTMLCanvasElement;
    shadowMap: { enabled: boolean; type: number };
    toneMapping: number;
    toneMappingExposure: number;
    constructor(params?: Record<string, any>);
    setPixelRatio(value: number): void;
    setSize(width: number, height: number): void;
    render(scene: any, camera: any): void;
    dispose(): void;
  }
  export class PMREMGenerator {
    constructor(renderer: WebGLRenderer);
    fromScene(scene: any, sigma?: number): { texture: any; dispose(): void };
    dispose(): void;
  }
  export class Scene {
    environment: any;
    background: any;
    fog: any;
    add(...objects: any[]): this;
    traverse(callback: (object: any) => void): void;
  }
  export class FogExp2 {
    constructor(color: any, density?: number);
  }
  export class Color {
    constructor(color?: any);
    set(color: any): this;
  }
  export class PerspectiveCamera {
    aspect: number;
    position: Vector3;
    constructor(fov?: number, aspect?: number, near?: number, far?: number);
    updateProjectionMatrix(): void;
    lookAt(x: number, y: number, z: number): void;
  }
  export class Vector3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
    set(x: number, y: number, z: number): this;
    setScalar(s: number): this;
    clone(): Vector3;
    add(v: Vector3): this;
    sub(v: Vector3): this;
    lerp(v: Vector3, alpha: number): this;
    multiplyScalar(s: number): this;
    normalize(): this;
    copy(v: Vector3): this;
  }
  export class Group {
    position: Vector3;
    rotation: Vector3;
    scale: Vector3;
    visible: boolean;
    add(...objects: any[]): this;
    lookAt(x: number, y: number, z: number): void;
  }
  export class Mesh {
    position: Vector3;
    rotation: Vector3;
    scale: Vector3;
    visible: boolean;
    castShadow: boolean;
    receiveShadow: boolean;
    material: any;
    geometry: any;
    constructor(geometry?: any, material?: any);
  }
  export class Material {
    transparent: boolean;
    opacity: number;
    dispose(): void;
  }
  export class MeshBasicMaterial extends Material {
    color: any;
    constructor(params?: Record<string, any>);
  }
  export class MeshStandardMaterial extends Material {
    emissive: Color;
    emissiveIntensity: number;
    color: any;
    constructor(params?: Record<string, any>);
  }
  export class MeshPhysicalMaterial extends Material {
    emissiveIntensity: number;
    constructor(params?: Record<string, any>);
  }
  export class PointsMaterial extends Material {
    constructor(params?: Record<string, any>);
  }
  export class LineBasicMaterial extends Material {
    constructor(params?: Record<string, any>);
  }
  export class SpriteMaterial extends Material {
    constructor(params?: Record<string, any>);
  }
  export class BufferAttribute {
    constructor(array: ArrayLike<number>, itemSize: number);
    setXYZ(index: number, x: number, y: number, z: number): this;
    needsUpdate: boolean;
  }
  export class BufferGeometry {
    setAttribute(name: string, attribute: BufferAttribute): this;
    getAttribute(name: string): BufferAttribute;
    setFromPoints(points: Vector3[]): this;
    dispose(): void;
  }
  export class CatmullRomCurve3 {
    constructor(points?: Vector3[]);
    getPointAt(u: number): Vector3;
  }
  export class QuadraticBezierCurve3 {
    constructor(v0: Vector3, v1: Vector3, v2: Vector3);
    getPoints(divisions?: number): Vector3[];
    getPointAt(u: number): Vector3;
  }
  export class CanvasTexture {
    wrapS: number;
    wrapT: number;
    repeat: { set(x: number, y: number): void };
    colorSpace: string;
    constructor(canvas: HTMLCanvasElement);
    dispose(): void;
  }
  export class Clock {
    getElapsedTime(): number;
  }
  export class AmbientLight {
    constructor(color?: any, intensity?: number);
  }
  export class HemisphereLight {
    constructor(skyColor?: any, groundColor?: any, intensity?: number);
  }
  export class DirectionalLight {
    position: Vector3;
    castShadow: boolean;
    shadow: any;
    constructor(color?: any, intensity?: number);
  }
  export class PointLight {
    position: Vector3;
    intensity: number;
    constructor(color?: any, intensity?: number, distance?: number);
  }
  export class SpotLight {
    position: Vector3;
    target: any;
    castShadow: boolean;
    intensity: number;
    constructor(color?: any, intensity?: number, distance?: number, angle?: number, penumbra?: number);
  }
  export class GridHelper {
    position: Vector3;
    material: any;
    constructor(size?: number, divisions?: number, color1?: any, color2?: any);
  }
  export class Sprite {
    scale: { set(x: number, y: number, z: number): void };
    position: Vector3;
    constructor(material?: any);
  }
  export class Points {
    rotation: Vector3;
    constructor(geometry?: any, material?: any);
  }
  export class Line {
    constructor(geometry?: any, material?: any);
  }
  export class IcosahedronGeometry {
    constructor(radius?: number, detail?: number);
  }
  export class TorusGeometry {
    constructor(radius?: number, tube?: number, radialSegments?: number, tubularSegments?: number, arc?: number);
  }
  export class TubeGeometry {
    constructor(path?: any, tubularSegments?: number, radius?: number, radialSegments?: number, closed?: boolean);
    dispose(): void;
  }
  export class CylinderGeometry {
    constructor(radiusTop?: number, radiusBottom?: number, height?: number, radialSegments?: number);
  }
  export class SphereGeometry {
    constructor(radius?: number, widthSegments?: number, heightSegments?: number);
  }
  export class BoxGeometry {
    constructor(width?: number, height?: number, depth?: number);
  }
  export class PlaneGeometry {
    constructor(width?: number, height?: number);
  }
  export class ConeGeometry {
    constructor(radius?: number, height?: number, radialSegments?: number);
  }
  export const AdditiveBlending: number;
  export const ACESFilmicToneMapping: number;
  export const PCFSoftShadowMap: number;
  export const RepeatWrapping: number;
  export const SRGBColorSpace: string;
}

declare module 'three/examples/jsm/controls/OrbitControls.js' {
  export class OrbitControls {
    enableDamping: boolean;
    dampingFactor: number;
    enablePan: boolean;
    minDistance: number;
    maxDistance: number;
    minPolarAngle: number;
    maxPolarAngle: number;
    autoRotate: boolean;
    autoRotateSpeed: number;
    target: any;
    constructor(object: any, domElement?: HTMLElement);
    addEventListener(type: string, listener: () => void): void;
    removeEventListener(type: string, listener: () => void): void;
    update(): boolean;
    dispose(): void;
  }
}

declare module 'three/examples/jsm/environments/RoomEnvironment.js' {
  export class RoomEnvironment {
    constructor();
    dispose(): void;
  }
}
