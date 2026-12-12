# OptimAddis MRS Lab website

Jekyll site for GitHub Pages. GitHub builds it automatically on every push; no local tools are required.

## Where to edit content

| What | File |
|---|---|
| Lab name, tagline, affiliation, email, links, hiring notice | `_data/lab.yml` |
| Home-page impact numbers | `_data/impact.yml` |
| Research themes, figures and related papers | `_data/research.yml` |
| Publications (`selected: true` shows on home page) | `_data/publications.yml` |
| Software and tools (`placeholder: true` = "Coming soon") | `_data/software.yml` |
| Edited MRS sequences on the Software page | `_data/sequences.yml` |
| Talks and presentations | `_data/presentations.yml` |
| People (PI profile, members, alumni) | `_data/people.yml` |
| Menu | `_data/navigation.yml` |
| News | `_posts/YYYY-MM-DD-short-title.md` |

To add a news item, copy an existing file in `_posts/`, change the date in the file name, the title and the text.

## Design files
- Styles: `assets/css/main.css` (colors and fonts are set at the top as variables)
- Hero spectrum animation: `assets/js/spectrum.js`
- Logo: `assets/img/logo-mark.svg`

## Preview locally (optional)
```
bundle install
bundle exec jekyll serve
```
Then open http://localhost:4000.

## Publish on GitHub Pages
1. On GitHub, create a public repository named exactly `gsimegn.github.io` (no README).
2. Upload the contents of this folder to it (drag and drop on github.com, or `git push`).
3. In the repository, open **Settings → Pages**, set **Source** to "Deploy from a branch", branch `main`, folder `/ (root)`.
4. After a minute or two the site is live at https://gsimegn.github.io.

To publish under a lab organization instead (for example `optimaddis-lab.github.io`), create the
organization, name the repository `<org>.github.io`, and change `url` in `_config.yml`.

## Images
- Research figures: `assets/img/research/` (referenced from `_data/research.yml`)
- People photos: `assets/img/people/` (portrait 4:5, about 800 × 1000 px)
