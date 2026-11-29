# یک بیت — 1beyt

![1beyt](assets/img/og.jpg)

**[1beyt.com](https://1beyt.com)** shows you a single beyt (couplet) of Persian poetry at a time, from Hafez, Khayyam, Rumi, Baba Taher, Shahriar and more.

## Using it

- **Next verse:** click the logo, press <kbd>Space</kbd> / <kbd>Enter</kbd> / <kbd>←</kbd>, or swipe right on a phone.
- **Previous verse:** <kbd>→</kbd> or swipe left (the last 10 are kept).
- **Pick a poet** from the dropdown. The poet is part of the URL, so links can be shared: `1beyt.com` is random, `1beyt.com/?p=hafez` is Hafez. Slugs are the same as Ganjoor's (`hafez`, `khayyam`, `moulavi`, `babataher`, `shahriar`, …).
- **Share / copy** a verse with the button under it (share sheet on phones, clipboard elsewhere).

## How it's built

One HTML file, one small JS file, no build step and no dependencies.

```
index.html          markup + all CSS
index.js            loading verses, history, gestures, share
assets/fonts/       Dastkhat (UI) and Dastkhat Bar (verses), subset woff2
assets/img/         background art, favicons, link-preview image
sitemap.xml         homepage + one ?p= URL per poet (update it when adding a poet)
robots.txt          points search engines to the sitemap
```

Verses come from [Ganjoor](https://ganjoor.net)'s embeddable `beyt.php` script.

To run it locally, serve the folder with any static server:

```sh
python3 -m http.server
```

It deploys as-is to GitHub Pages (`CNAME` → 1beyt.com).

## Fonts

[Dastkhat](https://github.com/dastyar-io/dastkhat-font) by Dastyar, licensed under the
SIL Open Font License 1.1 ([`assets/fonts/OFL.txt`](assets/fonts/OFL.txt)).
The files are subset to Persian/Arabic + basic Latin to keep them small. To rebuild them
from a new Dastkhat release (needs `pip install "fonttools[woff]"`):

```sh
U="U+0020-007E,U+00A0,U+00AB,U+00BB,U+00D7,U+0600-06FF,U+200C-200F,U+2010-2014,U+2018-201D,U+2026,U+2039-203A"
fonttools varLib.instancer Dastkhat-Variable.woff2 wght=400:900 -o d.ttf
pyftsubset d.ttf --unicodes="$U" --layout-features='*' --flavor=woff2 --output-file=assets/fonts/Dastkhat.woff2
fonttools varLib.instancer DastkhatBar-Variable.woff2 wght=400 -o b.ttf
pyftsubset b.ttf --unicodes="$U" --layout-features='*' --flavor=woff2 --output-file=assets/fonts/DastkhatBar-Regular.woff2
```

## Credits

Poems from [Ganjoor](https://ganjoor.net). Made with ♥ by [ramtina](https://github.com/RamtinA).
