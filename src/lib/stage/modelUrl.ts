/**
 * Where a `/models/...` file is fetched from. With VITE_MODELS_BASE set (the kingforall-models bucket's public
 * URL), models come from R2, whose keys mirror static/models (`node scripts/r2.mjs models` uploads them);
 * unset, they come from the site's own static/models. See docs/brain/art/blender-pipeline.md.
 */
const BASE = String(import.meta.env.VITE_MODELS_BASE ?? '').replace(/\/$/, '');

export function modelUrl(path: string): string {
	return BASE && path.startsWith('/models/') ? BASE + path : path;
}
