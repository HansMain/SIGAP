# Design: SIGAP

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: editorial
- Shape of the first page: app screen
- Theme: brand (preserved SIGAP warm ivory, academic crimson, and espresso charcoal palette)
- Axes: light/grotesk-sans/chromatic-crimson · posture: restrained

## Tokens
`FE - SIGAP/src/app/tokens.css` is the source of truth. The roles:
```css
@theme static {
  --color-paper: oklch(95.8% 0.008 60);
  --color-paper-2: oklch(98.4% 0.004 60);
  --color-paper-3: oklch(92.4% 0.011 58);
  --color-ink: oklch(21.5% 0.008 48);
  --color-ink-2: oklch(37% 0.009 48);
  --color-muted: oklch(50% 0.009 50);
  --color-rule: oklch(86.5% 0.011 56);
  --color-rule-2: oklch(77% 0.012 55);
  --color-dark: oklch(19% 0.012 18);
  --color-dark-2: oklch(25% 0.014 18);
  --color-dark-ink: oklch(96% 0.006 60);
  --color-dark-muted: oklch(75% 0.009 52);
  --color-dark-rule: oklch(31% 0.014 20);
  --color-accent: oklch(49.5% 0.195 27);
  --color-accent-hover: oklch(42.5% 0.175 27);
  --color-accent-deep: oklch(34% 0.145 24);
  --color-accent-soft: oklch(96% 0.018 22);
  --color-accent-border: oklch(86% 0.055 24);
  --color-accent-ink: oklch(98.5% 0.005 60);
  --color-focus: oklch(52% 0.21 27);
  --font-display: "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif;
  --font-body: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --radius-card: 12px;
  --radius-control: 10px;
  --radius-pill: 999px;
  --shadow-card: 0 1px 2px oklch(21.5% 0.008 48 / 0.06);
}
```
The spacing scale, the type scale, the easings and the durations live in `FE - SIGAP/src/app/tokens.css`.

## Controls
- Primary: `--color-accent` fill with `--color-accent-ink` · `10px` radius · `40px` height (`44px` coarse target)
- Secondary: `--color-paper-2` with `1px solid --color-rule-2` · same radius and height

## Motion
- Character: brisk; state transitions only (`--dur-micro` 120ms, `--dur-short` 220ms); under reduced motion everything ends at once.

## Exports
`FE - SIGAP/src/app/tokens.css` using Tailwind CSS v4 `@theme static` + `:root` and `FE - SIGAP/src/app/base.css` in `layer(base)`.
