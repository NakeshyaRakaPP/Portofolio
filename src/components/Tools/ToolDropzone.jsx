import { forwardRef } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

const ToolDropzone = forwardRef(
  function ToolDropzone(
    {
      tool,
      onReturn
    },
    ref
  ) {
    const { t, lang } = useLanguage();
    return (
      <div
        ref={ref}
        className={[
          'tool-dropzone',
          tool ? 'has-result' : ''
        ]
          .filter(Boolean)
          .join(' ')}
        role="region"
        aria-live="polite"
        aria-label="Tool detail area"
      >

        {/* =========================
            EMPTY STATE
        ========================== */}

        <div className="tool-dropzone-empty">
          <span
            className="drop-icon"
            aria-hidden="true"
          >
            <i className="bi bi-arrows-move" />
          </span>

          <strong>
            {t('toolsDropHere')}
          </strong>

          <span>
            {t('toolsDropOr')}
          </span>
        </div>


        {/* =========================
            RESULT STATE
        ========================== */}

        {tool && (
          <div className="tool-result">

            <button
              type="button"
              className="tool-return-btn"
              onClick={onReturn}
              aria-label={`Return ${tool.name} to its original position`}
            >
              <i
                className="bi bi-arrow-return-left"
                aria-hidden="true"
              />

              <span>
                Return
              </span>
            </button>


            <div className="tool-result-head">

              <span className="tool-result-logo">
                <img
                  src={tool.logo}
                  alt=""
                  loading="lazy"
                />
              </span>

              <strong>
                {tool.name}
              </strong>

            </div>


            <p>
              {lang === 'id' ? (tool.descriptionId ?? tool.description) : tool.description}
            </p>


            <div className="tool-result-level">

              <span>
                Proficiency
              </span>

              <strong>
                {tool.level}%
              </strong>

            </div>


            <div className="tool-progress">

              <span
                style={{
                  transform: `scaleX(${
                    tool.level / 100
                  })`
                }}
              />

            </div>

          </div>
        )}

      </div>
    );
  }
);

export default ToolDropzone;