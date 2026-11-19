import React from 'react';
import { Label } from '@/components/ui/label';

// Consistent field shell: required/optional marker, the control, and its error
// message directly underneath. `name` marks the wrapper so the first invalid
// field can be scrolled to and focused on submit.
export default function Field({ name, htmlFor, label, required, optional, error, children }) {
  return (
    <div data-field={name}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-0.5 text-rose-600" aria-hidden="true">*</span>}
        {optional && <span className="ml-1 font-normal text-muted-foreground">(optional)</span>}
      </Label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}