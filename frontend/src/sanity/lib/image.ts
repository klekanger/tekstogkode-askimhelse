import {createImageUrlBuilder, type SanityImageSource} from '@sanity/image-url'
import {sanityClient} from 'sanity:client'

const builder = createImageUrlBuilder(sanityClient)

/** Image URL builder that respects hotspot/crop. Example: urlFor(image).width(800).url() */
export function urlFor(source: SanityImageSource) {
  return builder.image(source).auto('format')
}
