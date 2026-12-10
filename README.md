# BuildHelp

BuildHelp is a three-page, English-language introduction to PC hardware and assembling a computer. It uses plain HTML and CSS, so it can be hosted directly with GitHub Pages.

Repository: https://github.com/Erdo0/BuildHelp

## Pages

| Page | Purpose |
| --- | --- |
| `index.html` | Introduces the site and offers two starting paths. |
| `components.html` | Explains eight core parts and practical compatibility checks. |
| `build-guide.html` | Walks through planning, compatibility, preparation, assembly, and first startup. |

`style.css` contains the shared design and responsive layout. `fan.svg` is the logo and favicon; `ryzen.png` is the processor image. The former `app.js` is no longer needed because navigation uses standard links and page anchors.

## How it works

- The angled navigation and centered fan logo are built with CSS Grid and `clip-path`.
- Relative links between HTML files work locally and under a GitHub Pages project path.
- Component and guide links use fragment IDs to jump to sections without JavaScript.
- CSS media queries change multi-column sections to one column and keep guide section links available on narrow screens.
- Semantic elements, descriptive link text, image alternatives, visible keyboard focus, and `aria-current` support navigation.

## Preview and publish

Open `index.html` in a browser to preview the site. Before publishing, check all three pages at desktop and phone widths and follow the links between them.

To publish from GitHub after committing and pushing the files, open **Settings → Pages**, choose **Deploy from a branch**, and select `main` and `/ (root)`. The expected project URL is `https://erdo0.github.io/BuildHelp/` once deployment finishes.
