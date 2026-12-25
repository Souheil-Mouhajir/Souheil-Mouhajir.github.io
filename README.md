# souheil-mouhajir.github.io

This is the source of my personal website. It is built with [Quarto](https://quarto.org).

- `now.yml` has the city in the window, and `cities.yml` has every city with its photograph. The command `python3 move.py Meknes` changes the city.
- `working.yml` has the note on the desk, and `_reviews.md` has the book reviews.
- `photos.yml` has the photographs on the wall.
- `timeline.yml` has the short updates in the journal.
- `published.yml`, `papers.yml` and `notes.yml` have the writing on the library shelves, and `library.yml`, `french.yml` and `arabic.yml` have the books that inspire me.
- `posts/` has one folder per note or journal entry on this site.
- `academic.yml` has the data projects made for class and `fun.yml` the ones made outside class. `skills` fills the skill buttons, which `skills.js` runs.
- `index.qmd`, `desk.scss` and `desk.js` make the desk, and `images/desk/` has its objects.
- `feeds.py` runs after each build and gives every entry of the RSS feeds its own link. `feed.css` is the look of the feeds in a browser, and `rss.qmd` is the page that explains them.
- `about.qmd` has the biography, and `cv/` has the CV.
- `docs/` is the built website, which GitHub Pages serves.

The command `quarto render` rebuilds every page after a change. The songs of the radio are in `desk.js`. The credits page lists the sources of the photographs and the objects.
