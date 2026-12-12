# Build “A Story Written in Grey”

## Goal
Turn the uploaded brief into a complete, mobile-friendly, cinematic story that leads from a moonlit castle to a playful date invitation.

## What will be built
- Replace the home-page placeholder with a single scrolling story: castle opening, editable photo gallery with lightbox, personal letter, favorite-things cards, final note, and invitation.
- Give the castle and kitten scenes original visual assets; keep personal photo spaces clearly empty and ready for later uploads.
- Add the requested interactions: gate-opening transition, gentle chapter reveals, photo lightbox, YES celebration, always-clickable NO with all seven labels and persistent kitten reveal, plus an optional music control that starts off.
- Put all copy, photo entries/captions, music source, invitation wording, and kitten image reference in one plainly organized content file.
- Establish a charcoal, silver, pearl, and restrained muted-blue design system with distinctive serif, sans-serif, and handwritten typography.
- Set page-specific social metadata and add focused tests for the invitation’s NO sequence and kitten threshold.

## Implementation approach
Use the existing TanStack Start home route and Tailwind v4 design tokens. Add Framer Motion only if needed for the story transitions, reuse the installed icon library, and keep all interactions client-side. Personal photographs and music remain replaceable configuration entries because none were supplied.

## Verification
Run the focused tests, inspect the preview on desktop and mobile, exercise the opening, gallery, music toggle, and YES/NO invitation flow, and check the latest build diagnostics.
