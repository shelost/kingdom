import * as THREE from 'three';
import { rng } from './geo';
import { rigMaterial, type RigUniforms } from './rig';

/**
 * What a ship shown alone is made of: sawn timber, red lacquer, fired roof tile, gilt bronze, silk and
 * woven sail matting. Each is the rig's painted material with a grain laid over it: one small greyscale
 * tile per stuff, drawn once, projected along the ship's own axes (so timber grain runs fore and aft
 * with the planks and nothing needs unwrapping), darkening the paint and raising a little relief.
 */

export type ShipStuff = 'wood' | 'lacquer' | 'tile' | 'gilt' | 'silk' | 'cloth';

type Look = {
	/** Metres one tile of the grain covers. */
	span: number;
	/** How strongly the grain darkens and lightens the paint (0..1). */
	tone: number;
	/** Relief: the grain read as a height. */
	bump: number;
	roughness: number;
	metalness: number;
	rim: number;
	draw: (g: CanvasRenderingContext2D, n: number, r: () => number) => void;
};

/** A wavy line right across the tile whose wave closes on itself, so the tile repeats without a seam. */
function strand(g: CanvasRenderingContext2D, n: number, y: number, amp: number, waves: number, phase: number): void {
	g.beginPath();
	for (let x = 0; x <= n; x += 4) {
		const yy = y + Math.sin((x / n) * Math.PI * 2 * waves + phase) * amp;
		if (x === 0) g.moveTo(x, yy);
		else g.lineTo(x, yy);
	}
	g.stroke();
}

const LOOKS: Record<ShipStuff, Look> = {
	// sawn pine and zelkova: long grain, a few darker growth bands, the odd knot the grain bends round
	wood: {
		span: 1.5,
		tone: 0.85,
		bump: 0.011,
		roughness: 0.84,
		metalness: 0,
		rim: 0.1,
		draw(g, n, r) {
			for (let i = 0; i < 260; i++) {
				const dark = r() < 0.62;
				g.strokeStyle = dark ? `rgba(40,40,40,${0.05 + r() * 0.2})` : `rgba(235,235,235,${0.04 + r() * 0.14})`;
				g.lineWidth = 0.6 + r() * (dark ? 2.2 : 3.4);
				const y = r() * n;
				for (const dy of [-n, 0, n]) strand(g, n, y + dy, 1 + r() * 5, 1 + Math.floor(r() * 3), r() * 6.28);
			}
			for (let i = 0; i < 5; i++) {
				const x = r() * n;
				const y = r() * n;
				for (let k = 5; k > 0; k--) {
					g.strokeStyle = `rgba(30,30,30,${0.1 + 0.05 * k})`;
					g.lineWidth = 1;
					g.beginPath();
					g.ellipse(x, y, k * 3.2, k * 1.5, 0, 0, Math.PI * 2);
					g.stroke();
				}
			}
		}
	},
	// lacquered timber: the grain almost filled, a brushed sheen
	lacquer: {
		span: 1.2,
		tone: 0.3,
		bump: 0.003,
		roughness: 0.36,
		metalness: 0,
		rim: 0.14,
		draw(g, n, r) {
			for (let i = 0; i < 120; i++) {
				g.strokeStyle = r() < 0.5 ? `rgba(60,60,60,${0.04 + r() * 0.1})` : `rgba(230,230,230,${0.04 + r() * 0.1})`;
				g.lineWidth = 1 + r() * 4;
				strand(g, n, r() * n, 1 + r() * 2, 1, r() * 6.28);
			}
		}
	},
	// fired grey tile: speckled, sooted in patches, lichen-pale in others
	tile: {
		span: 0.9,
		tone: 0.9,
		bump: 0.008,
		roughness: 0.66,
		metalness: 0,
		rim: 0.08,
		draw(g, n, r) {
			for (let i = 0; i < 2600; i++) {
				const v = r() < 0.5 ? 50 : 220;
				g.fillStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.12})`;
				const s = 1 + r() * 5;
				g.fillRect(r() * n, r() * n, s, s);
			}
			for (let i = 0; i < 26; i++) {
				const v = r() < 0.6 ? 40 : 230;
				const x = r() * n;
				const y = r() * n;
				const rad = 14 + r() * 40;
				for (const dx of [-n, 0, n])
					for (const dy of [-n, 0, n]) {
						const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
						gr.addColorStop(0, `rgba(${v},${v},${v},0.16)`);
						gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
						g.fillStyle = gr;
						g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
					}
			}
		}
	},
	// gilt bronze: bright, faintly hammered
	gilt: {
		span: 0.5,
		tone: 0.22,
		bump: 0.004,
		roughness: 0.3,
		metalness: 0.85,
		rim: 0.05,
		draw(g, n, r) {
			for (let i = 0; i < 700; i++) {
				const v = r() < 0.5 ? 70 : 215;
				const x = r() * n;
				const y = r() * n;
				const rad = 3 + r() * 9;
				const gr = g.createRadialGradient(x, y, 0, x, y, rad);
				gr.addColorStop(0, `rgba(${v},${v},${v},0.2)`);
				gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
				g.fillStyle = gr;
				g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
			}
		}
	},
	// silk: a fine twill, and a woven figure of cloud heads that catches the light
	silk: {
		span: 0.7,
		tone: 0.42,
		bump: 0.004,
		roughness: 0.4,
		metalness: 0.05,
		rim: 0.32,
		draw(g, n, r) {
			g.lineWidth = 1;
			for (let i = -n; i < n * 2; i += 4) {
				g.strokeStyle = (i / 4) % 2 ? 'rgba(60,60,60,0.16)' : 'rgba(235,235,235,0.14)';
				g.beginPath();
				g.moveTo(i, 0);
				g.lineTo(i + n, n);
				g.stroke();
			}
			const step = n / 4;
			for (let a = 0; a < 4; a++)
				for (let b = 0; b < 4; b++) {
					const x = (a + ((b % 2) * 0.5 + 0.25)) * step;
					const y = (b + 0.5) * step;
					g.strokeStyle = 'rgba(245,245,245,0.3)';
					g.lineWidth = 2.5;
					for (let k = 0; k < 3; k++) {
						g.beginPath();
						g.arc(x + (k - 1) * step * 0.17, y - (k === 1 ? step * 0.09 : 0), step * (0.11 + r() * 0.02), Math.PI, 0);
						g.stroke();
					}
					g.beginPath();
					g.moveTo(x - step * 0.28, y);
					g.quadraticCurveTo(x, y + step * 0.14, x + step * 0.3, y + step * 0.02);
					g.stroke();
				}
		}
	},
	// a sail of woven matting: strands over and under, each cell lit along its strand
	cloth: {
		span: 0.55,
		tone: 1,
		bump: 0.02,
		roughness: 0.95,
		metalness: 0,
		rim: 0.12,
		draw(g, n, r) {
			const cells = 32;
			const s = n / cells;
			for (let a = 0; a < cells; a++)
				for (let b = 0; b < cells; b++) {
					const across = (a + b) % 2 === 0;
					const gr = across ? g.createLinearGradient(0, b * s, 0, (b + 1) * s) : g.createLinearGradient(a * s, 0, (a + 1) * s, 0);
					const lift = 150 + r() * 50;
					gr.addColorStop(0, 'rgb(62,62,62)');
					gr.addColorStop(0.5, `rgb(${lift},${lift},${lift})`);
					gr.addColorStop(1, 'rgb(62,62,62)');
					g.fillStyle = gr;
					g.fillRect(a * s, b * s, s + 0.5, s + 0.5);
				}
		}
	}
};

const GRAIN = new Map<ShipStuff, THREE.CanvasTexture>();

/** The grain tile of a stuff: mid grey is the paint untouched. Drawn once, kept for the session. */
function grain(stuff: ShipStuff): THREE.Texture | null {
	const have = GRAIN.get(stuff);
	if (have) return have;
	if (typeof document === 'undefined') return null;
	const n = 512;
	const c = document.createElement('canvas');
	c.width = c.height = n;
	const g = c.getContext('2d');
	if (!g) return null;
	g.fillStyle = 'rgb(128,128,128)';
	g.fillRect(0, 0, n, n);
	LOOKS[stuff].draw(g, n, rng(stuff.length * 31 + stuff.charCodeAt(0)));
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.colorSpace = THREE.NoColorSpace;
	t.anisotropy = 8;
	GRAIN.set(stuff, t);
	return t;
}

/**
 * The rig's painted material with a stuff's grain over it. The geometry is in the ship's own axes
 * (z fore and aft), and the grain is projected along them, so it needs no texture coordinates. Flags
 * still wave and figures are untouched: this is the hull material and nothing more.
 */
export function shipMaterial(u: RigUniforms, stuff: ShipStuff): THREE.MeshStandardMaterial {
	const look = LOOKS[stuff];
	const mat = rigMaterial(u, `ship-${stuff}`, { figure: false, side: THREE.DoubleSide, rim: look.rim });
	mat.roughness = look.roughness;
	mat.metalness = look.metalness;
	const tex = grain(stuff);
	if (!tex) return mat;
	const base = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, renderer) => {
		base.call(mat, sh, renderer);
		sh.uniforms.uGrain = { value: tex };
		sh.uniforms.uGrainK = { value: new THREE.Vector3(1 / look.span, look.tone, look.bump) };
		sh.vertexShader = sh.vertexShader
			.replace('#include <common>', `#include <common>\nvarying vec3 vShipP;\nvarying vec3 vShipN;`)
			.replace('#include <fog_vertex>', `#include <fog_vertex>\nvShipP = position;\nvShipN = normal;`);
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nuniform vec3 uGrainK;\nvarying vec3 vShipP;\nvarying vec3 vShipN;`)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				vec3 shipW = pow(abs(normalize(vShipN)), vec3(6.0));
				shipW /= (shipW.x + shipW.y + shipW.z);
				float shipG = texture2D(uGrain, vShipP.zy * uGrainK.x).r * shipW.x + texture2D(uGrain, vShipP.zx * uGrainK.x).r * shipW.y + texture2D(uGrain, vShipP.xy * uGrainK.x).r * shipW.z;
				diffuseColor.rgb *= mix(1.0, shipG * 2.0, uGrainK.y);`
			)
			.replace(
				'#include <normal_fragment_maps>',
				`#include <normal_fragment_maps>
				{
					vec2 shipDH = vec2(dFdx(shipG), dFdy(shipG)) * uGrainK.z;
					vec3 shipSX = dFdx(-vViewPosition);
					vec3 shipSY = dFdy(-vViewPosition);
					vec3 shipR1 = cross(shipSY, normal);
					vec3 shipR2 = cross(normal, shipSX);
					float shipDet = dot(shipSX, shipR1);
					vec3 shipGrad = sign(shipDet) * (shipDH.x * shipR1 + shipDH.y * shipR2);
					normal = normalize(abs(shipDet) * normal - shipGrad);
				}`
			);
	};
	mat.customProgramCacheKey = () => `stage-ship-${stuff}`;
	return mat;
}
