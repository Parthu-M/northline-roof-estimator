import type { PublicQuestion } from "@/types/config";

type Props = {
  question: PublicQuestion;
  value: string | number | undefined;
  error?: string;
  onChange: (value: string | number) => void;
};

export function QuestionField({ question, value, error, onChange }: Props) {
  if (question.type === "number") {
    return (
      <div className="field-group">
        <label className="question-label" htmlFor={question.key}>
          {question.label}
          {question.unit && <span className="unit">{question.unit}</span>}
        </label>
        <input
          id={question.key}
          className={`text-input text-input--large ${error ? "input-error" : ""}`}
          type="number"
          inputMode="decimal"
          min={question.min}
          max={question.max}
          value={value ?? ""}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${question.key}-error` : undefined}
          autoFocus
          onChange={(event) => onChange(event.target.value)}
        />
        {(question.min !== undefined || question.max !== undefined) && (
          <p className="field-hint">
            {question.min !== undefined && question.max !== undefined
              ? `${question.min.toLocaleString()}–${question.max.toLocaleString()} ${question.unit ?? ""}`
              : question.min !== undefined
                ? `Minimum ${question.min.toLocaleString()} ${question.unit ?? ""}`
                : `Maximum ${question.max?.toLocaleString()} ${question.unit ?? ""}`}
          </p>
        )}
        {error && <p className="field-error" id={`${question.key}-error`}>{error}</p>}
      </div>
    );
  }

  return (
    <fieldset className="field-group">
      <legend className="question-label">{question.label}</legend>
      <div className="option-grid">
        {question.options?.map((option) => (
          <label className={`choice-card ${value === option.value ? "choice-card--selected" : ""}`} key={option.value}>
            <span className="choice-indicator" aria-hidden="true" />
            <span>{option.label}</span>
            <input
              className="sr-only"
              type="radio"
              name={question.key}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
          </label>
        ))}
      </div>
      {error && <p className="field-error">{error}</p>}
    </fieldset>
  );
}
