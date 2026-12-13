# Security Policy

## Supported versions

Security fixes are applied to the `main` branch. There are no long-term
support branches at this time.

## Reporting a vulnerability

Please do **not** open a public GitHub issue for security vulnerabilities.

Use GitHub's private vulnerability reporting:

1. Open the repository's **Security** tab.
2. Select **Advisories**.
3. Choose **Report a vulnerability**.

Include:

- affected area (web, mobile, Supabase schema/RLS, Edge Function, bot),
- reproduction steps or proof of concept,
- impact and any known mitigations.

Do not include production secrets, personal notes, real user content, or
personal data in the report. Use redacted examples.

## Scope

In scope:

- authentication and session handling,
- Supabase RLS, Storage policies, and SECURITY DEFINER functions,
- secret handling and AI provider/BYOK boundaries,
- document, media, and channel ingestion,
- privilege escalation or cross-workspace data access.

Out of scope:

- findings that only affect a developer's local machine,
- missing best-practice headers without a demonstrated impact,
- spam or social engineering.

## Secret handling

Secrets must never be committed. Local values belong in untracked
`.env.local` files. If a secret is exposed, rotate it immediately and report
the exposure privately.
