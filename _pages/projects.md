---
layout: page
title: projects
permalink: /projects/
description: Research in progress, and tools I have released.
nav: true
nav_order: 1
---

{% assign groups = "research,software" | split: "," %}

<div class="projects">
{% for g in groups %}
<h2 class="category">{{ g }}</h2>
{% assign items = site.projects | where: "category", g | sort: "importance" %}
<div class="row row-cols-1 row-cols-md-3">
{% for project in items %}{% include projects.liquid %}{% endfor %}
</div>
{% endfor %}
</div>
