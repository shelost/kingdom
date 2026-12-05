/**
 * Making and releasing WebGL renderers, one way for every scene in the app.
 *
 * Threlte disposes a renderer when its Canvas unmounts but leaves the GL
 * context to the garbage collector. Browsers keep only a handful of live
 * contexts (about sixteen) and drop the oldest when a new one comes, so moving
 * between the shelf, the map, the stage and a page of diagrams could blank a
 * scene. Every canvas makes its renderer here and gives it back here.
 */
import { PCFShadowMap, WebGLRenderer, type WebGLRendererParameters } from 'three';

/**
 * Soft shadows for every scene. three r18x folded PCFSoftShadowMap into
 * PCFShadowMap (asking for the old one warns each time and gets this anyway).
 */
export const SCENE_SHADOWS = PCFShadowMap;

/** Defaults for the site's scenes: transparent over the page, smoothed edges, the fast GPU. */
const DEFAULTS: WebGLRendererParameters = {
	alpha: true,
	antialias: true,
	powerPreference: 'high-performance'
};

let glProbe: boolean | null = null;

/**
 * Whether this browser will give a scene a WebGL context at all. Some will not: the GPU is
 * blocklisted, hardware acceleration is off, a locked-down webview, a remote desktop. Asked
 * once and remembered. Mount every canvas through `GlGate`, which reads this: a renderer that
 * throws while a page mounts takes the page's whole reactive tree down with it.
 */
export function webglAvailable(): boolean {
	if (glProbe != null) return glProbe;
	if (typeof document === 'undefined') return false;
	try {
		const gl = document.createElement('canvas').getContext('webgl2');
		glProbe = !!gl;
		// give the probe's context straight back; browsers keep only a handful alive
		gl?.getExtension('WEBGL_lose_context')?.loseContext();
	} catch {
		glProbe = false;
	}
	return glProbe;
}

/** Pass as Threlte's `createRenderer`, with the scene's own overrides. */
export function createGlRenderer(
	canvas: HTMLCanvasElement,
	params: Omit<WebGLRendererParameters, 'canvas'> = {}
): WebGLRenderer {
	return new WebGLRenderer({ ...DEFAULTS, ...params, canvas });
}

/**
 * Hand the context back as the canvas unmounts. Call it from the component's
 * teardown; the microtask lets Threlte's own dispose run first.
 */
export function releaseGlRenderer(renderer: WebGLRenderer | null | undefined): void {
	if (!renderer) return;
	queueMicrotask(() => renderer.forceContextLoss());
}
