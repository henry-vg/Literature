import { Fragment } from "react";
import type { PageSection } from "./pagination";
import "./text.css";

export default function TextBody({
  textType,
  sections,
  headingLevel,
}: {
  textType: string;
  sections: PageSection[];
  headingLevel: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <div className="text-body" data-text-type={textType}>
      {sections.map((section) => (
        <Fragment key={section.index}>
          {!section.continued &&
            (section.title ? (
              <Heading className="section-title">{section.title}</Heading>
            ) : (
              section.index > 0 && <hr className="section-break" />
            ))}
          {section.blocks.map((block, index) =>
            block.kind === "paragraph" ? (
              <p key={index}>{block.text}</p>
            ) : (
              <p key={index} className="stanza">
                {block.verses.map((verse, verseIndex) => (
                  <span key={verseIndex} className="verse">
                    {verse}
                  </span>
                ))}
              </p>
            ),
          )}
        </Fragment>
      ))}
    </div>
  );
}
