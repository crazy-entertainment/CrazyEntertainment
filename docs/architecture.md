# Architecture

## Pages

`index.html` contains the studio homepage and project catalog. `privacy.html` and `impressum.html` are standalone pages that share `style.css`, the brand mark and navigation links. Keep their root URLs and substantive text stable. The Crazy Enhancer for YouTube store listing uses `/privacy.html`.

The site uses relative links so the same source runs at the domain root and under a repository subpath. GitHub Pages publishes the root of `main`. `CNAME` names the custom domain, and `.nojekyll` enables static delivery. The site has no application backend or bundler. The only third-party resource in the current pages is Google Fonts.

## Project cards

Each card supplies its heading, description, chips and optional media to the single native dialog. The current draft has one placeholder card. Its template declares three local WebP layers and no available GIF. Projects with thumbnails declare each layer's dimensions and position in their templates. `main.js` activates a template when its images are marked ready and falls back if a layer fails.

The dialog uses an optional live iframe after activation or loads a local GIF with a static poster fallback. The iframe gives way to a local preview after a failed or stalled load, and visitors can also switch to the preview themselves. Media cleanup cancels pending work and removes sources on close. The close control receives initial focus and closing restores focus to the invoking card. Cards with a `time.card-updated` element can show relative Git activity dates.

`main.js` also runs mobile navigation and scroll reveals. Core content and navigation remain available without JavaScript. Website animations run independently of the operating system's animation preference.
