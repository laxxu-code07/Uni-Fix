export default function InfoNotice({ children, className = "" }) {
  return (
    <div className={`info-notice ${className}`.trim()} role="status">
      <img src="/icons/info.svg" alt="" />
      <span>{children}</span>
    </div>
  );
}