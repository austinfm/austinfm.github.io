# austinfm.github.io

Personal site, built with Jekyll and [al-folio](https://github.com/alshedivat/al-folio) (MIT).

| To change | Edit |
| --- | --- |
| Home page | `_pages/about.md` |
| CV | `_data/cv.yml`, then `bin/make_cv_pdf.py` |
| Projects | `_projects/` |
| Papers | `_bibliography/papers.bib`; set `nav: true` in `_pages/publications.md` |
| A page about a paper | copy `templates/paper.md` to `_projects/` |
| Token usage | `bin/update_tokens.py` |

Build with `bin/build.sh`, publish with `bin/deploy.sh`.
