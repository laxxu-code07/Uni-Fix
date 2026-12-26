import { useState } from "react";

export function Field({ label, id, className = "", ...inputProps }) {
  const [showPassword, setShowPassword] = useState(false);
  const { type = "text", ...restInputProps } = inputProps;
  const isPassword = type === "password";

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
        <input id={id} className="field-control" type={type} {...restInputProps} />
      )}
    </div>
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
