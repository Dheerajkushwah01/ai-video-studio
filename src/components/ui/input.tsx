import * as React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function Input({ label, className, type = "text", ...props }: InputProps) {
  return (
    <div className="w-full">
      {label && <span className="label-text">{label}</span>}
      <input
        type={type}
        className={["input-field", className].filter(Boolean).join(" ")}
        {...props}
      />
    </div>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export function Textarea({ label, className, ...props }: TextareaProps) {
  return (
    <div className="w-full">
      {label && <span className="label-text">{label}</span>}
      <textarea
        className={["input-field min-h-[140px] resize-y", className].filter(Boolean).join(" ")}
        {...props}
      />
    </div>
  );
}