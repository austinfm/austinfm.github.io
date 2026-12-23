---
layout: about
title: about
permalink: /
subtitle: PhD student, Mechanical Science and Engineering, <a href="https://illinois.edu">University of Illinois Urbana-Champaign</a>

selected_papers: false
social: true
announcements:
  enabled: false
latest_posts:
  enabled: false
---

I work on manufacturing automation and quality control in the King Lab, advised by [William P. King](https://mechse.illinois.edu/people/profile/wpk). Most of my research asks the same question in different settings: how do you measure what a process actually made, quickly enough to correct it?

At the moment that means three things:

- **Inkjet printing.** Imaging droplets in flight and relating what they do to the quality of the printed result.
- **3D reconstruction and metrology.** Turning photos and scans into geometry you can measure, and checking how far that geometry can be trusted.
- **CAD from other inputs.** Recovering editable, parametric models from text, drawings and point clouds.

Before Illinois I studied mechanical engineering, with a mechatronics focus, at the University of Washington.

I also use AI agents heavily in my research, and I [publish how many tokens they use](/tokens/), day by day and model by model.

## Projects

<div class="projects">
<div class="row row-cols-1 row-cols-md-3">
{% assign featured = site.projects | where: "category", "research" | sort: "importance" %}
{% for project in featured limit: 3 %}{% include projects.liquid %}{% endfor %}
</div>
</div>
