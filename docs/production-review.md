# Remaining production checks

This guide records areas that need release verification. Work status lives
in the [tracker](TRACKER.md).

| Area | Evidence to collect before broader rollout |
| --- | --- |
| Client resilience | A render failure produces a recoverable fallback. |
| Public weather traffic | Express and Netlify deployments enforce suitable traffic and vendor quota limits. |
| Diagnostics | Logs distinguish vendor failures, application errors, and timeouts without logging secrets. |
| Overlay accessibility | Keyboard focus enters and stays in modal details and returns to the opener. Touch dock actions have a discoverable alternative to long-press. |
| Installed app | Supported browsers pass install, update, and cached reload checks on the intended devices. |
| Browser regression | The main search, dashboard, settings, provider switch, and saved-city journeys run against a built candidate. |

The backend already shares response handling across hosts, applies upstream
deadlines, and has fixture tests plus opt-in live provider checks. See the
[verification workflow](dev-workflow.md).
