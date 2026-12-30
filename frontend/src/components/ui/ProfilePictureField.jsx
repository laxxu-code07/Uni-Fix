import { useEffect, useState } from "react";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxFileSize = 5 * 1024 * 1024;

export default function ProfilePictureField({ id, name = "profilePicture", label, required = false, currentPicture = "", error: fieldError = "" }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleChange(event) {
    const selected = event.target.files?.[0] ?? null;
    setError("");
    if (selected && !allowedTypes.has(selected.type)) {
      event.target.value = "";
      setFile(null);
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (selected && selected.size > maxFileSize) {
      event.target.value = "";
      setFile(null);
      setError("The image must be 5 MB or smaller.");
      return;
    }
    setFile(selected);
  }

  const image = previewUrl || currentPicture;
  const visibleError = fieldError || error;

  return (
    <div className="form-field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="flex flex-wrap items-center gap-4">
        {image ? (
          <img className="h-16 w-16 rounded-full border border-slate-200 object-cover" src={image} alt={file ? "Selected profile picture preview" : "Current profile picture"} />
        ) : (
          <div className="grid h-16 w-16 place-items-center rounded-full bg-slate-100 text-[10px] text-slate-500" aria-hidden="true">No photo</div>
        )}
        <div className="min-w-0 flex-1">
          <input
            id={id}
            name={name}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required={required}
            onChange={handleChange}
            aria-describedby={`${id}-hint${visibleError ? ` ${id}-error` : ""}`}
            aria-invalid={Boolean(visibleError)}
            className="field-control h-auto min-h-0 px-2 py-2 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700"
          />
          <p id={`${id}-hint`} className="mt-1 text-xs font-normal text-slate-500">JPG, PNG, or WebP; up to 5 MB.</p>
          {visibleError && <p id={`${id}-error`} className="mt-1 text-xs text-red-700" role="alert">{visibleError}</p>}
        </div>
      </div>
    </div>
  );
}
