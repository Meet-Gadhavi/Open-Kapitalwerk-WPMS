function Diamond(props: React.ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      role="status"
      aria-label="Loading"
      {...props}
    >
      <style>
        {`
            @keyframes spin-pixel {
              0%, 100% { opacity: 0.12; }
              18% { opacity: 1; }
              72% { opacity: 0.12; }
            }
            .pixel-1, .pixel-2, .pixel-3, .pixel-4,
            .pixel-5, .pixel-6, .pixel-7, .pixel-8 {
              will-change: opacity;
            }
            .pixel-1 { animation: spin-pixel 0.96s cubic-bezier(0.4, 0, 0.2, 1) 0s infinite; }
            .pixel-2 { animation: spin-pixel 0.96s cubic-bezier(0.4, 0, 0.2, 1) -0.84s infinite; }
            .pixel-3 { animation: spin-pixel 0.96s cubic-bezier(0.4, 0, 0.2, 1) -0.72s infinite; }
            .pixel-4 { animation: spin-pixel 0.96s cubic-bezier(0.4, 0, 0.2, 1) -0.60s infinite; }
            .pixel-5 { animation: spin-pixel 0.96s cubic-bezier(0.4, 0, 0.2, 1) -0.48s infinite; }
            .pixel-6 { animation: spin-pixel 0.96s cubic-bezier(0.4, 0, 0.2, 1) -0.36s infinite; }
            .pixel-7 { animation: spin-pixel 0.96s cubic-bezier(0.4, 0, 0.2, 1) -0.24s infinite; }
            .pixel-8 { animation: spin-pixel 0.96s cubic-bezier(0.4, 0, 0.2, 1) -0.12s infinite; }
          `}
      </style>
      {/* Top */}
      <rect className="pixel-1" x="8" y="0" width="4" height="4" />
      {/* Top Right */}
      <rect className="pixel-2" x="12" y="4" width="4" height="4" />
      {/* Right */}
      <rect className="pixel-3" x="16" y="8" width="4" height="4" />
      {/* Bottom Right */}
      <rect className="pixel-4" x="12" y="12" width="4" height="4" />
      {/* Bottom */}
      <rect className="pixel-5" x="8" y="16" width="4" height="4" />
      {/* Bottom Left */}
      <rect className="pixel-6" x="4" y="12" width="4" height="4" />
      {/* Left */}
      <rect className="pixel-7" x="0" y="8" width="4" height="4" />
      {/* Top Left */}
      <rect className="pixel-8" x="4" y="4" width="4" height="4" />
    </svg>
  );
}

export { Diamond };
