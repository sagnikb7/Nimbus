import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function DetailEducation({ topic, blocks, className }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();

  return (
    <div className={`${className} weather-detail-wide`}>
      <button
        type="button"
        className="detail-education-toggle"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((open) => !open)}
      >
        Learn about {topic}
        <ChevronDown aria-hidden="true" />
      </button>
      <div id={contentId} hidden={!expanded}>
        {expanded && (
          <div className="detail-education-content">
            {blocks.map(({ title, body }) => (
              <div className="detail-education-block" key={title}>
                <h4 className="detail-education-title">{title}</h4>
                <p className="detail-education-body">{body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
