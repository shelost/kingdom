/**
 * One live widget of each kind, in the order a reader first meets them, baked at build.
 * About and the Guide show a handful of these; reading them from here keeps the script
 * (`virtual:story/blocks`, most of the app's weight) off those pages.
 */
import specimens from 'virtual:story/specimens';
import type { WidgetInstance } from '$lib/widgets';

export const WIDGET_SPECIMENS = specimens as unknown as WidgetInstance[];
