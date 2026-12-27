const narrativeFields = ["biography", "strengths", "weaknesses", "secret"];

export default function CharacterNarrativeFields({
  value,
  onChange,
  labels,
  layout = "edit",
  onVisibilityChange,
  membersLoading = false,
  campaignId,
}) {
  if (layout === "create") {
    return (
      <>
        <div className="form-section">
          <h2>{labels.storyTitle}</h2>
          {narrativeFields.slice(0, 3).map((field) => (
            <label key={field}>
              {labels[field]}
              <textarea name={field} value={value[field] ?? ""} onChange={onChange} rows={field === "biography" ? 5 : 3} />
            </label>
          ))}
        </div>
        <div className="form-section">
          <h2>{labels.secretTitle}</h2>
          <label>
            {labels.secret}
            <textarea name="secret" value={value.secret ?? ""} onChange={onChange} rows={3} />
          </label>
        </div>
      </>
    );
  }

  return narrativeFields.map((field) => (
    <label key={field} className="edit-field">
      <div className="knowledge-field-header">
        <span>{labels[field]}</span>
        <button
          type="button"
          className="knowledge-btn"
          onClick={() => onVisibilityChange?.(field)}
          disabled={membersLoading || !campaignId}
        >
          {labels.visibility}
        </button>
      </div>
      <textarea
        name={field}
        value={value[field] ?? ""}
        onChange={onChange}
        rows={field === "biography" || field === "secret" ? 5 : 4}
      />
    </label>
  ));
}
