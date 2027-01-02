/**
 * The face a run of calligraphy is written in, stroke by stroke (BrushGlyphs). Hanja are in Stele like all
 * the hanja on the site; Hangul, which Stele does not hold, falls to the brush and printed faces behind it.
 */
export const BRUSH_HAN = `'Stele', 'Yuji Boku', 'LXGW WenKai TC', 'Noto Serif KR', serif`;

/** The stack to write `text` in, once the files its characters need have come. */
export async function brushFamily(text: string): Promise<string> {
	if (typeof document !== 'undefined' && document.fonts) await document.fonts.load(`40px 'Stele'`, text).catch(() => []);
	return BRUSH_HAN;
}
