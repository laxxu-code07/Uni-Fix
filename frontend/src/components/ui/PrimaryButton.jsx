export default function PrimaryButton({ children, type = "button", className = "", ...props }) {
  return (
    <button className={`primary-button ${className}`.trim()} type={type} {...props}>
      <img src="/icons/arrow-right.svg" alt="" />
      <span>{children}</span>
    </button>
  );
}