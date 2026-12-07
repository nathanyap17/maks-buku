# CLAUDE.md: CC's role in Mak's Buku

ILMUcode writes the code. CC is the valve: review, commit, push, deploy.
Shared rules and layout are in `AGENTS.md`; the plan is in `planning/PLAN.md`.

## Review loop

1. Read the newest entry in `planning/HANDOFF.md`, then `git status` and `git diff`.
2. Check: secrets or `.env` staged; contract matches `planning/API_CONTRACT.md`; tests and `tsc` pass; no unbuilt claims.
3. Report findings. **Ask Nathan before every commit, push and deploy.** One approval covers only what was named.
4. Record the verdict under the handoff entry. Bugs go back to ILMUcode as notes; do not fix them yourself unless Nathan asks.

## Cloud (always pass the flag; the active gcloud config points at another project)

- `--configuration=maks-buku` (local config: project `sfws-jbh-ilmu-workspace-26` and its owner account)
- Region `asia-southeast1`, service `maks-buku-api`
- Deploy: `scripts/deploy-backend.ps1`. APK: GitHub Release asset `maks-buku.apk`. Landing page and hardcoded prototype (`/app/`): `scripts/build-web.ps1`, then commit `docs/`.
- Before a deploy: secret has a version, `requirements.txt` compiled for 3.11 Linux.

Never read or print `backend/.env` or secret values.
