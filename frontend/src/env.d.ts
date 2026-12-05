/// <reference types="astro/client" />
/// <reference types="@sanity/astro/module" />

interface ImportMetaEnv {
  readonly PUBLIC_SANITY_PROJECT_ID: string
  readonly PUBLIC_SANITY_DATASET: string
  readonly PUBLIC_SANITY_STUDIO_URL: string
  readonly PUBLIC_SITE_URL: string
  readonly SANITY_API_READ_TOKEN?: string
  /** SMTP2GO API key for course signups (ADR 0005). Server only. */
  readonly SMTP2GO_API_KEY?: string
  /** Sender of course signup emails, e.g. «Askim Helse <pamelding@askimhelse.no>». Its domain must be verified in SMTP2GO. */
  readonly SIGNUP_FROM_EMAIL?: string
}

declare namespace App {
  interface Locals {
    /** True on the preview host, where draft mode is allowed and nothing is cached (ADR 0002). */
    preview: boolean
  }
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
