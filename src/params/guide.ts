import { GUIDE } from '$lib/guide';
import type { ParamMatcher } from '@sveltejs/kit';

/** The guide's page answers at her own name, and at the names she had before (which send on to it). */
export const match: ParamMatcher = (param) => param === GUIDE.slug || (GUIDE.formerly as readonly string[]).includes(param);
