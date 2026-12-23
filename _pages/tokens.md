---
layout: page
title: tokens
permalink: /tokens/
description: How many tokens my AI agents use, by day and by model.
nav: true
nav_order: 2
---

<link rel="stylesheet" href="{{ '/assets/css/tokens.css' | relative_url }}">
<div id="tokens" class="tk" data-src="{{ '/assets/json/token_usage.json' | relative_url }}"><p>Loading usage data…</p></div>
<noscript>This chart needs JavaScript. The <a href="{{ '/assets/json/token_usage.json' | relative_url }}">raw data</a> does not.</noscript>
<script defer src="{{ '/assets/js/tokens.js' | relative_url }}"></script>

## How this is counted

The numbers come from the logs that my coding and research agents write on lab machines, including the swarms of agents that run my benchmarks. Each response is counted once, on the day it was made (US Central time).

- **All tokens** is everything a model processed: input, output, and cached context. An agent rereads its context at every step, so cached context is most of the total for Claude models.
- **Output only** is the text the models wrote. Some days before October 12, 2026 have a total but no output count.
- **Self-hosted lab models** are models served on lab hardware, grouped together.

Older logs have gaps, so treat the totals before December 22, 2026 as a minimum. Usage from other tools, such as chat apps, is not included.
