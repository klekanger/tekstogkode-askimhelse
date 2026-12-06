import {createImageUrlBuilder, type SanityImageSource} from '@sanity/image-url'
import {sanityClient} from 'sanity:client'

/**
 * Image URL builder that respects hotspot/crop. Example: urlFor(image).width(800).url()
 * Built per call because the builder copies the client's dataset, which the local preview can switch (local-dataset.ts).
 */
export function urlFor(source: SanityImageSource) {
  return createImageUrlBuilder(sanityClient).image(source).auto('format')
}
