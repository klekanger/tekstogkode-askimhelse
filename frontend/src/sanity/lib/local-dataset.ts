import type {SanityClient} from '@sanity/client'
import {validatePreviewUrl} from '@sanity/preview-url-secret'
import {sanityClient} from 'sanity:client'

/** The datasets the local Studio has a workspace for, at /<dataset> (studio/sanity.config.ts). */
const LOCAL_DATASETS = ['production', 'development']

/**
 * Validates the Presentation Tool's preview secret. Local development only (`astro dev`): the secret is created in
 * the dataset of the Studio workspace that sent it, so if it isn't in this frontend's dataset, the other local
 * datasets are tried. When one matches, the dev server switches to it, so the preview shows the workspace you're
 * editing in. The switch lasts until another workspace opens the preview or the dev server restarts.
 * Deployed builds only check the configured dataset.
 */
export async function validatePreviewSecret(client: SanityClient, url: string) {
  const current = client.config().dataset
  const result = await validatePreviewUrl(client, url)
  if (result.isValid || !import.meta.env.DEV) return result

  for (const dataset of LOCAL_DATASETS.filter((d) => d !== current)) {
    const other = await validatePreviewUrl(client.withConfig({dataset}), url)
    if (other.isValid) {
      switchDataset(current, dataset)
      return other
    }
  }
  return result
}

/** Points the shared client, and with it every query, image URL and click-to-edit link, at another dataset. */
function switchDataset(from: string | undefined, dataset: string) {
  const {stega} = sanityClient.config()
  // Links to the local Studio end in the workspace, /<dataset> (astro.config.mjs). Others are left alone.
  const studioUrl =
    typeof stega.studioUrl === 'string' && from && stega.studioUrl.endsWith(`/${from}`)
      ? `${stega.studioUrl.slice(0, -from.length)}${dataset}`
      : stega.studioUrl
  sanityClient.config({dataset, stega: {...stega, studioUrl}})
  console.info(`[sanity] Preview switched to the «${dataset}» dataset`)
}
