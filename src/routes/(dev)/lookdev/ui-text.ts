/**
 * SPIKE-002 round 4 (throwaway): SDF lettering for the themed ornaments (room plates, the board's
 * rim letters, the shelf's name plates). Only the two bundled families (Cinzel, Cormorant Garamond),
 * in the weights and styles each theme reads best in; no network fonts. Ink materials are memoized
 * per look, so every plate of a theme shares one.
 */
import cinzel500 from '@fontsource/cinzel/files/cinzel-latin-500-normal.woff?url';
import cinzel700 from '@fontsource/cinzel/files/cinzel-latin-700-normal.woff?url';
import cinzel800 from '@fontsource/cinzel/files/cinzel-latin-800-normal.woff?url';
import cinzel900 from '@fontsource/cinzel/files/cinzel-latin-900-normal.woff?url';
import cormorant600 from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff?url';
import cormorant700 from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff?url';
import cormorant700i from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-700-italic.woff?url';
import { type Material, MeshStandardMaterial } from 'three';
import { Text } from 'troika-three-text';

/** The bundled faces by role. */
export const FONTS = {
	cinzel500,
	cinzel700,
	cinzel800,
	cinzel900,
	cormorant600,
	cormorant700,
	cormorant700i
};

/** A lettering style: face, tracking, case, an optional outline, and the width per character at size 1 (for sizing plates). */
export type Lettering = {
	font: string;
	spacing: number;
	upper?: boolean;
	outline?: { width: string; color: string };
	/** Average advance per character at font size 1, tracking included. */
	em: number;
};

const inks = new Map<string, MeshStandardMaterial>();

/** A memoized ink: paint (roughness) with an optional glow (emissive colour and strength). */
export const ink = (rough = 0.5, glow?: [string, number]): MeshStandardMaterial => {
	const key = `${rough}/${glow?.join('/') ?? ''}`;
	const made =
		inks.get(key) ??
		new MeshStandardMaterial({
			roughness: rough,
			emissive: glow?.[0] ?? '#000000',
			emissiveIntensity: glow?.[1] ?? 0
		});
	inks.set(key, made);
	return made;
};

/** Frees the inks (they rebuild on next use). */
export const disposeInks = (): void => {
	inks.forEach((m) => m.dispose());
	inks.clear();
};

/** A centered SDF text mesh in the xy plane facing +z, in a lettering style. */
export const sdf = (
	s: string,
	size: number,
	color: string,
	style: Lettering,
	material: Material,
	onSync: () => void
): Text => {
	const t = new Text();
	t.text = style.upper ? s.toUpperCase() : s;
	t.font = style.font;
	t.fontSize = size;
	t.color = color;
	t.anchorX = 'center';
	t.anchorY = 'middle';
	t.letterSpacing = style.spacing;
	if (style.outline) {
		t.outlineWidth = style.outline.width;
		t.outlineColor = style.outline.color;
	}
	t.material = material;
	t.sync(onSync);
	return t;
};

/** The rough width of `s` set at `size` in a lettering style. */
export const widthOf = (s: string, size: number, style: Lettering): number =>
	s.length * size * style.em;
