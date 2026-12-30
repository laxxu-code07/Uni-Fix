import { useState } from "react";

export function Field({ label, id, className = "", error = "", ...inputProps }) {
  const [showPassword, setShowPassword] = useState(false);
  const { type = "text", ...restInputProps } = inputProps;
  const isPassword = type === "password";
  const describedBy = [restInputProps["aria-describedby"], error ? `${id}-error` : ""]
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <div className={`form-field ${className}`.trim()}>
      <label className="field-label" htmlFor={id}>{label}</label>
      {isPassword ? (
        <span className="password-control">
          <input
            id={id}
            className="field-control"
            {...restInputProps}
            type={showPassword ? "text" : "password"}
            aria-invalid={error ? "true" : restInputProps["aria-invalid"]}
            aria-describedby={describedBy}
          />
          <button
            className="password-toggle"
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </span>
      ) : (
        <input
          id={id}
          className="field-control"
          type={type}
          {...restInputProps}
          aria-invalid={error ? "true" : restInputProps["aria-invalid"]}
          aria-describedby={describedBy}
        />
      )}
      {error && <p className="field-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

export function SelectField({ label, id, children, className = "", error = "", ...selectProps }) {
  const describedBy = [selectProps["aria-describedby"], error ? `${id}-error` : ""]
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <div className={`form-field ${className}`.trim()}>
      <label className="field-label" htmlFor={id}>{label}</label>
      <span className="select-wrap">
        <select
          id={id}
          className="field-control"
          {...selectProps}
          aria-invalid={error ? "true" : selectProps["aria-invalid"]}
          aria-describedby={describedBy}
        >
          {children}
        </select>
        <img src="/icons/chevron-down.svg" alt="" />
      </span>
      {error && <p className="field-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}
