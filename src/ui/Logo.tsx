import type { JSX } from '@solidjs/web';
import { LOGO } from './logo-paths';

export function Logo(props: { class?: string }): JSX.Element {
	return (
		<svg
			class={['block', props.class]}
			viewBox={`${LOGO.left} 0 ${LOGO.width} ${LOGO.height}`}
			fill="currentColor"
			aria-hidden="true"
		>
			<path d={LOGO.sheet} />
			<path
				d={LOGO.cross}
				transform={`translate(${LOGO.crossLeft} ${LOGO.crossTop}) scale(${LOGO.crossScale})`}
			/>
		</svg>
	);
}
