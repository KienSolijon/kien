interface LoadingScreenProps {
  progress: number;
  statusText: string;
  fadingOut?: boolean;
}

export function LoadingScreen({
  progress,
  statusText,
  fadingOut = false,
}: LoadingScreenProps) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading game ${pct}%`}
      data-testid="app-loading-screen"
      className={`fixed inset-0 z-50 bg-[#071822] flex items-center justify-center overflow-hidden select-none transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
    >
      {/* Atmospheric widescreen fill for PC & tablets without cropping the main poster */}
      <img
        src="/assets/aistudio/image_2baa4cac-7617-4f41-8ed9-6f95ac6e7d88_2d3a597f.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-20 blur-md scale-105 pointer-events-none"
        draggable={false}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(7,24,34,0.25)_20%,rgba(4,14,20,0.94)_100%)] pointer-events-none"
      />

      {/* Responsive splash frame fitting PC, tablet, and phone screens cleanly */}
      <div className="relative z-10 flex items-center justify-center w-full h-full p-0 sm:p-4">
        <div className="relative inline-flex items-center justify-center max-w-full max-h-full sm:rounded-2xl overflow-hidden shadow-2xl border-0 sm:border sm:border-emerald-400/20 bg-[#071822]">
          <img
            src="/assets/aistudio/image_2baa4cac-7617-4f41-8ed9-6f95ac6e7d88_2d3a597f.jpg"
            alt="Snakes & Ladders: Wild Edition loading screen"
            referrerPolicy="no-referrer"
            className="block max-h-[100dvh] sm:max-h-[calc(100dvh-2rem)] max-w-[100vw] sm:max-w-[calc(100vw-2rem)] w-auto h-auto object-contain select-none"
            draggable={false}
          />

          {/* Live animated loading progress bar aligned with the splash artwork footer */}
          <div className="absolute inset-x-0 bottom-0 h-[19%] bg-[linear-gradient(to_top,#081922_74%,rgba(8,25,34,0.95)_88%,transparent_100%)] flex flex-col items-center justify-end pb-[4%] px-[8%] text-center">
            <div className="font-display font-extrabold tracking-widest text-[#FDE68A] text-[clamp(11px,2vh,16px)] [text-shadow:0_2px_4px_rgba(0,0,0,0.9)]">
              LOADING...
            </div>

            <div className="mt-1 w-full max-w-[290px] h-[clamp(20px,3.1vh,28px)] rounded-full bg-[#3A2714] border-2 border-[#F5B041] p-0.5 shadow-inner relative overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#16A34A] via-[#4ADE80] to-[#BEF264] transition-[width] duration-150 ease-out"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-white font-mono-num font-extrabold text-[clamp(10px,1.8vh,13px)] [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
                {pct}%
              </span>
            </div>

            <p className="mt-1.5 text-[clamp(10px,1.65vh,13px)] font-semibold text-amber-50/95 max-w-full truncate [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
              {statusText}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
