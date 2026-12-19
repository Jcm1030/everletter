import { EditorialImage } from "@/components/landing/editorial-image";
import { dictionaries, type Locale } from "@/lib/i18n";

interface BrandStoryProps {
  locale?: Locale;
}

export function BrandStory({ locale = "en" }: BrandStoryProps) {
  const t = dictionaries[locale].brandStory;

  return (
    <section
      id="story"
      className="relative scroll-mt-20 border-b border-[#c8a26b]/20 bg-[#fcf8f3]"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-22 lg:grid-cols-12 lg:gap-16 lg:px-8">
        {/* Editorial Photography Frame */}
        <div className="lg:col-span-5">
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-[2rem] border border-[#c8a26b]/30 bg-[#f6efe6]/50"
            />
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.6rem] border border-[#c8a26b]/35 bg-[#f6efe6] letter-card-shadow">
              <EditorialImage
                src="/images/editorial/story-desk.jpg"
                alt="Editorial linen writing desk with cotton stationery, brass seal, and blush roses in warm morning sunlight"
                className="h-full w-full object-cover"
                fallbackLabel="Quiet morning letter"
              />
            </div>
          </div>
        </div>

        {/* Emotional Brand Storytelling */}
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#53674f]">
            <span className="h-px w-8 bg-[#8fa189]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>

          <h2 className="font-display mt-4 text-balance text-3xl font-semibold leading-[1.14] text-[#2d1f24] sm:text-4xl lg:text-[2.65rem]">
            {t.title}
          </h2>

          <div className="mt-6 space-y-4 text-base leading-relaxed text-[#57444a]">
            {t.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-8 border-t border-[#c8a26b]/30 pt-6">
            <blockquote className="font-display text-xl italic leading-snug text-[#7c2b41] sm:text-2xl">
              “{t.pullQuote}”
            </blockquote>
            <p className="mt-3 text-xs font-medium uppercase tracking-[0.18em] text-[#6b585f]">
              {t.signatureNote}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
