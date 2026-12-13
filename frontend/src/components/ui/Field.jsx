export function Field({ label, id, className = "", ...inputProps }) {
  return (
    <label className={`form-field ${className}`.trim()} htmlFor={id}>
      <span className="field-label">{label}</span>
      <input id={id} className="field-control" {...inputProps} />
    </label>
  );
}

export function SelectField({ label, id, children, className = "", ...selectProps }) {
  return (
    <label className={`form-field ${className}`.trim()} htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="select-wrap">
        <select id={id} className="field-control" {...selectProps}>
          {children}
        </select>
        <img src="/icons/chevron-down.svg" alt="" />
      </span>
    </label>
  );
}