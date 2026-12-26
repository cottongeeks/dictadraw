# Elephant gathering

Reconstruct the supplied landscape illustration in DictaDraw. Eight contemplative
figures fold around a cream elephant. Keep the proportions of the reference,
including its narrow, uneven plum border, the high arc of the figures' backs,
the fan of the near ear, the curled trunk and the flame-like ribbons at right.

Build the silhouettes and interlocking limbs as editable Paper.js paths. Give the
faces projecting noses, crescent lids, spiral ears and vermilion mouths. Model
the planes with directional gradients and narrow contact shadows. Use warm ochre,
sienna, near-black plum, pale ivory, muted olive and a few blue-black accents.
Evaluate the vector composition before adding a separate painted surface.

## Locked

The uploaded image is the composition and colour reference.

## Rendering

Run `pnpm art:render elephant-gathering`. The named layers up through
`frame` are vector artwork. Hide or remove the last layer, `surface`, for
a clean version. Its single transparent PNG is generated from seeded noise
and the lightness of the underlying shapes in `surface/paint.ts`.
