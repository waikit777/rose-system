import React from "react";

export default function AuthLayout({ icon: Icon, title, subtitle, footer, children, accent = "primary", logo, titleClass = "text-3xl" }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          {logo ? (
            <img src={logo} alt="ROSE" className="h-14 w-auto mx-auto mb-4" />
          ) : (
            <div className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4 ${accent === "rose" ? "bg-rose-600 text-white" : "bg-primary text-primary-foreground"}`}>
              <Icon className="w-7 h-7" aria-hidden="true" />
            </div>
          )}
          <h1 className={`${titleClass} font-bold tracking-tight text-foreground`}>{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-2">{subtitle}</p>}
        </div>
        <div className="bg-card rounded-2xl shadow-sm border border-border p-8">
          {children}
        </div>
        {footer && (
          <p className="text-center text-sm text-muted-foreground mt-6">{footer}</p>
        )}
      </div>
    </div>
  );
}