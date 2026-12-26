import type { JSX } from '@solidjs/web';
import type { ParentProps } from 'solid-js';
import { Section } from '../ui/elements';
import { QuietMasthead } from '../ui/Masthead';

/** The frame of every page for the survivors: larger text, no distractions. */
export function QuietPage(
	props: ParentProps<{ title: string; intro?: string; isCompact?: boolean }>
): JSX.Element {
	return (
		<div class="text-[1.3rem]">
			<QuietMasthead isCompact={props.isCompact} />
			<main>
				<Section quiet isCompact={props.isCompact} title={props.title} intro={props.intro}>
					{props.children}
				</Section>
			</main>
		</div>
	);
}
