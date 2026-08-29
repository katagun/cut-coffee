# Cut Coffee

An evidence-based, openly persuasive website arguing for cutting coffee — built on a
research dossier that documents the opposing case at full strength.

**Thesis:** what we know best about coffee is what it costs; what we know worst is what
it gives. The benefit literature is graded ~25% "low" and ~75% "very low" quality and
is not reproduced when genetics is used to strip out confounding. The harms that *are*
established — lost sleep, dependence, amplified anxiety, raised LDL from unfiltered
brewing — come from randomised trials.

## Run it

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>. Static HTML — no build step, no dependencies, no
trackers.

## Structure

```
index.html      The argument (+ interactive caffeine decay calculator)
evidence.html   Filterable table of all 29 findings by evidence tier and direction
steelman.html   The case FOR coffee, argued to win
quit.html       Six-rung ladder, taper planner, at-risk groups
sources.html    51 primary sources
assets/         style.css · app.js
docs/           The research dossier the site is built from
```

## docs/

| File | Subject |
|---|---|
| [00-methodology.md](docs/00-methodology.md) | Evidence hierarchy, GRADE, conflicts of interest |
| [01-pharmacology.md](docs/01-pharmacology.md) | Composition, adenosine mechanism, dose variability |
| [02-the-case-for-coffee.md](docs/02-the-case-for-coffee.md) | The pro-coffee argument at full strength |
| [03-the-case-against-coffee.md](docs/03-the-case-against-coffee.md) | Harms, ranked by evidence strength |
| [04-the-causal-problem.md](docs/04-the-causal-problem.md) | Confounding, Mendelian randomisation, funding |
| [05-special-populations.md](docs/05-special-populations.md) | Pregnancy, adolescents, genotype, drug interactions |
| [06-beyond-health.md](docs/06-beyond-health.md) | Water, climate, labour, money, sugar |
| [07-verdict.md](docs/07-verdict.md) | Bottom line, the six-rung ladder, falsification conditions |
| [references.md](docs/references.md) | Full source list |

## Editorial rules

These are enforced throughout, and are what separate this from the coffee-cures-cancer
genre it is arguing against:

1. No claim without a citation in `docs/references.md`.
2. Effect sizes over adjectives; relative risk always labelled as relative.
3. The strongest counter-argument gets its own page, not a footnote.
4. Coffee ≠ caffeine ≠ unfiltered coffee — never blurred.
5. "Not beneficial" and "harmful" are different claims — never blurred.
6. Evidence that contradicts the thesis is printed anyway (see the Borges 2023
   pregnancy MR, the null blood-pressure trials, and the entire "For coffee" filter).
7. The conditions under which this argument would be wrong are stated in advance, on
   [the homepage](index.html#fair).

## Disclaimer

Nothing here is medical advice.
