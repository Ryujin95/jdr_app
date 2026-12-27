export default function CharacterIdentityFields({
  value,
  onChange,
  labels,
  layout = "edit",
  ownerCandidates = [],
  membersLoading = false,
}) {
  const isEditLayout = layout === "edit";
  const fieldClass = isEditLayout ? "edit-field" : undefined;

  const textField = (name, type = "text", extraProps = {}) => (
    <label className={fieldClass} key={name}>
      {isEditLayout ? <span>{labels[name]}</span> : labels[name]}
      <input
        type={type}
        name={name}
        value={value[name] ?? ""}
        onChange={onChange}
        {...extraProps}
      />
    </label>
  );

  if (!isEditLayout) {
    return (
      <>
        <div className="form-row">
          {textField("firstname")}
          {textField("lastname")}
        </div>
        <div className="form-row">
          {textField("nickname", "text", { required: true })}
          {textField("age", "number", { min: "0" })}
        </div>
        <div className="form-row">
          {textField("clan", "text", { placeholder: labels.clanPlaceholder })}
          <label className="checkbox-label">
            <input type="checkbox" name="isPlayer" checked={!!value.isPlayer} onChange={onChange} />
            {labels.isPlayer}
          </label>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="edit-grid">
        {textField("nickname", "text", { required: true })}
        {textField("firstname")}
        {textField("lastname")}
        {textField("age", "text", { inputMode: "numeric" })}
        {textField("clan")}
        <label className="edit-field edit-checkbox">
          <input type="checkbox" name="isPlayer" checked={!!value.isPlayer} onChange={onChange} />
          <span>{labels.isPlayer}</span>
        </label>
      </div>

      {value.isPlayer && (
        <label className="edit-field">
          <span>{labels.ownerUserId}</span>
          <select name="ownerUserId" value={value.ownerUserId || ""} onChange={onChange} disabled={membersLoading}>
            <option value="">{membersLoading ? labels.loading : labels.choosePlayer}</option>
            {ownerCandidates.map((member) => {
              const memberId = member.userId ?? member.id;
              if (!memberId) return null;
              return <option key={String(memberId)} value={String(memberId)}>{member.username || member.email || `User #${memberId}`}</option>;
            })}
          </select>
        </label>
      )}
    </>
  );
}
