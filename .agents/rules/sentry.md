# Sentry Metrics Rules

- Grouping attributes: Map Sentry custom conversion/funnel metrics using dimensions `tier`, `scan_outcome`, `scan_type`, `scan_trigger`, and `nudge_trigger`.
- Parameter format: Group custom properties under the `attributes` parameter key (not `tags`) to comply with Sentry SDK v10+.
