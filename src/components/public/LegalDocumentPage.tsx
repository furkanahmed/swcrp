import PublicContactPanel from "@/components/public/PublicContactPanel";
import PublicPageHero from "@/components/public/PublicPageHero";

export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

interface LegalDocumentPageProps {
  eyebrow: string;
  icon: string;
  title: string;
  description: string;
  lastUpdated: string;
  intro: string;
  sections: LegalSection[];
  contactTitle: string;
  contactDescription: string;
}

// Shared static layout for the Privacy Policy and Terms and Conditions pages.
export default function LegalDocumentPage({
  eyebrow,
  icon,
  title,
  description,
  lastUpdated,
  intro,
  sections,
  contactTitle,
  contactDescription,
}: LegalDocumentPageProps) {
  return (
    <div className="flex flex-col">
      <PublicPageHero
        icon={icon}
        eyebrow={eyebrow}
        title={title}
        description={description}
      />

      <section className="border-t border-outline-variant bg-surface-low py-12 md:py-18">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <article className="flex flex-col gap-8 rounded-2xl border border-outline-variant bg-base-100 p-6 sm:p-8 lg:p-10">
            <p className="border-b border-outline-variant pb-5 text-body-sm text-on-surface-variant">
              Last updated:{" "}
              <span className="font-mono text-mono-sm tabular-nums text-base-content">
                {lastUpdated}
              </span>
            </p>

            <p className="text-pretty text-body-lg text-on-surface-variant">{intro}</p>

            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="flex scroll-mt-28 flex-col gap-3"
              >
                <h2 className="text-headline-md text-base-content">{section.title}</h2>

                {section.paragraphs?.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-pretty text-body-md text-on-surface-variant"
                  >
                    {paragraph}
                  </p>
                ))}

                {section.bullets && (
                  <ul className="flex list-disc flex-col gap-2 pl-5 text-body-md text-on-surface-variant marker:text-primary">
                    {section.bullets.map((bullet) => (
                      <li key={bullet} className="text-pretty pl-1">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </article>
        </div>
      </section>

      <PublicContactPanel title={contactTitle} description={contactDescription} />
    </div>
  );
}
