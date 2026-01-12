interface ControlsProps {
  isPlaying: boolean;
  speed: number;
  currentTime: number;
  totalDuration?: number;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
}

export function Controls({
  isPlaying,
  speed,
  currentTime,
  totalDuration = 0,
  onPlay,
  onPause,
  onReset,
  onSpeedChange,
}: ControlsProps) {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = totalDuration > 0 ? (currentTime % totalDuration) / totalDuration * 100 : 0;

  return (
    <div className="flex items-center gap-5 py-4 px-5 bg-[#2c3e50] rounded-lg text-white">
      <div className="font-mono text-xl font-bold min-w-[120px]">
        {formatTime(currentTime)}
        {totalDuration > 0 && (
          <span className="text-sm opacity-70"> / {formatTime(totalDuration)}</span>
        )}
      </div>

      {totalDuration > 0 && (
        <div className="w-[150px] h-1.5 bg-[#34495e] rounded-sm overflow-hidden">
          <div
            className="h-full bg-[#27ae60] transition-[width] duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div className="flex gap-2.5">
        <button
          onClick={onReset}
          className="w-10 h-10 rounded-full border-none bg-[#34495e] text-white text-base cursor-pointer flex items-center justify-center transition-colors duration-200 hover:opacity-90"
          title="Reset"
        >
          ⏮
        </button>

        <button
          onClick={isPlaying ? onPause : onPlay}
          className="w-[50px] h-[50px] rounded-full border-none bg-[#27ae60] text-white text-xl cursor-pointer flex items-center justify-center transition-colors duration-200 hover:opacity-90"
          title={isPlaying ? 'Pauze' : 'Afspelen'}
        >
          {isPlaying ? '⏸' : '▶'}
        </button>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-sm">Snelheid:</label>
        <select
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
          className="py-1.5 px-2.5 rounded border-none bg-[#34495e] text-white cursor-pointer"
        >
          <option value={0.25}>0.25x</option>
          <option value={0.5}>0.5x</option>
          <option value={1}>1x</option>
          <option value={1.5}>1.5x</option>
          <option value={2}>2x</option>
        </select>
      </div>
    </div>
  );
}
